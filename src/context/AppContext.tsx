import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react'
import {
  CHALLENGES,
  DIFFICULTIES,
  DIFFICULTY_META,
  type Difficulty,
} from '@/data/challenges'
import type { AlgorithmId } from '@/lib/crypto'
import {
  loadActiveLabChallenge,
  saveActiveLabChallenge,
  type ActiveLabChallenge,
} from '@/lib/labSession'
import {
  EMPTY_STATE,
  STORAGE_KEY,
  computeAchievements,
  computeScore,
  loadPersistedState,
  parseBackupJson,
  recomputeOperatorLeaderboardEntry,
  type ActivityItem,
  type AppSettings,
  type LeaderboardEntry,
  type PersistedState,
} from '@/lib/storage'

export type { ActivityItem, AppSettings, LeaderboardEntry }

export interface LabHandoff {
  algorithm?: AlgorithmId
  text?: string
  challengeId?: string
  challengeDifficulty?: Difficulty
  challengeLevel?: number
  challengeTitle?: string
}

interface AppContextValue {
  state: PersistedState
  activeDifficulty: Difficulty
  setActiveDifficulty: (difficulty: Difficulty) => void
  setOperatorName: (name: string) => void
  markHintUsed: (challengeId: string) => void
  revealHintStep: (challengeId: string, step: 1 | 2) => void
  recordChallengeAttempt: (
    challengeId: string,
    correct: boolean,
  ) => { pointsAwarded: number; alreadySolved: boolean }
  setCurrentLevel: (difficulty: Difficulty, levelIndex: number) => void
  resetDifficultyProgress: (difficulty: Difficulty) => void
  resetAllProgress: () => void
  clearLeaderboard: () => void
  updateSettings: (partial: Partial<AppSettings>) => void
  exportProgressJson: () => string
  importProgressJson: (jsonText: string) => { ok: boolean; error?: string }
  labHandoff: LabHandoff | null
  setLabHandoff: (handoff: LabHandoff | null) => void
  consumeLabHandoff: () => LabHandoff | null
  activeLabChallenge: ActiveLabChallenge | null
  setActiveLabChallenge: (session: ActiveLabChallenge | null) => void
  earnedAchievements: string[]
  totalScore: number
  successRate: number | null
  operatorRank: number | null
}

const AppContext = createContext<AppContextValue | null>(null)

export function AppProvider({ children }: { children: React.ReactNode }) {
  const [state, setState] = useState<PersistedState>(() => loadPersistedState(localStorage))
  const [activeDifficulty, setActiveDifficulty] = useState<Difficulty>('beginner')
  const [labHandoff, setLabHandoffState] = useState<LabHandoff | null>(null)
  const [activeLabChallenge, setActiveLabChallenge] = useState<ActiveLabChallenge | null>(() =>
    loadActiveLabChallenge(localStorage),
  )
  const stateRef = useRef(state)
  stateRef.current = state

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
      // Storage quota or privacy mode — keep working in-memory
    }
  }, [state])

  useEffect(() => {
    saveActiveLabChallenge(localStorage, activeLabChallenge)
  }, [activeLabChallenge])

  useEffect(() => {
    document.documentElement.dataset.reducedMotion = state.settings.reducedMotion ? 'true' : 'false'
  }, [state.settings.reducedMotion])

  const setOperatorName = useCallback((rawName: string) => {
    const clean = rawName.trim().slice(0, 32)
    setState((prev) => ({ ...prev, operatorName: clean }))
  }, [])

  const setCurrentLevel = useCallback((difficulty: Difficulty, levelIndex: number) => {
    setState((prev) => ({
      ...prev,
      currentLevelByDifficulty: {
        ...prev.currentLevelByDifficulty,
        [difficulty]: Math.max(0, levelIndex),
      },
    }))
  }, [])

  const markHintUsed = useCallback((challengeId: string) => {
    setState((prev) => {
      if (prev.hintUsedIds.includes(challengeId) || prev.completedIds.includes(challengeId)) {
        return prev
      }
      return { ...prev, hintUsedIds: [...prev.hintUsedIds, challengeId] }
    })
  }, [])

  const revealHintStep = useCallback((challengeId: string, step: 1 | 2) => {
    setState((prev) => {
      const currentStage = prev.hintStageById[challengeId]
      const nextStage: 1 | 2 = currentStage === 2 || step === 2 ? 2 : 1
      const shouldCharge =
        !prev.hintUsedIds.includes(challengeId) && !prev.completedIds.includes(challengeId)
      if (currentStage === nextStage && !shouldCharge) return prev
      return {
        ...prev,
        hintUsedIds: shouldCharge ? [...prev.hintUsedIds, challengeId] : prev.hintUsedIds,
        hintStageById: {
          ...prev.hintStageById,
          [challengeId]: nextStage,
        },
      }
    })
  }, [])

  const recordChallengeAttempt = useCallback((challengeId: string, correct: boolean) => {
    const challenge = CHALLENGES.find((c) => c.id === challengeId)
    if (!challenge) return { pointsAwarded: 0, alreadySolved: false }

    // Compute return summary from ref so the setState updater remains pure under StrictMode.
    const current = stateRef.current
    const alreadySolved = correct && current.completedIds.includes(challengeId)
    const usedHint = current.hintUsedIds.includes(challengeId)
    const basePts = DIFFICULTY_META[challenge.difficulty].pointsPerChallenge
    const pointsAwarded =
      !correct || alreadySolved ? 0 : usedHint ? Math.round(basePts * 0.8) : basePts

    setState((prev) => {
      const nextAttempts = {
        total: prev.attempts.total + 1,
        correct: prev.attempts.correct + (correct ? 1 : 0),
      }

      if (!correct) {
        return { ...prev, attempts: nextAttempts }
      }

      const prevSolved = prev.completedIds.includes(challengeId)
      const nextCompleted = prevSolved ? prev.completedIds : [...prev.completedIds, challengeId]
      const prevHintUsed = prev.hintUsedIds.includes(challengeId)
      const award = prevSolved ? 0 : prevHintUsed ? Math.round(basePts * 0.8) : basePts
      const now = new Date().toISOString()

      const nextLog: ActivityItem[] = prevSolved
        ? prev.activityLog
        : [
            {
              id: `${challengeId}-${Date.now()}`,
              challengeId,
              difficulty: challenge.difficulty,
              level: challenge.level,
              title: challenge.title,
              cipherType: challenge.cipherType,
              timestamp: now,
              usedHint: prevHintUsed,
              points: award,
            },
            ...prev.activityLog,
          ].slice(0, 20)

      const nextBoard = recomputeOperatorLeaderboardEntry(
        prev.leaderboard,
        prev.operatorName,
        nextCompleted,
        prev.hintUsedIds,
        nextAttempts,
        now,
      )

      return {
        ...prev,
        completedIds: nextCompleted,
        attempts: nextAttempts,
        activityLog: nextLog,
        leaderboard: nextBoard,
      }
    })

    return { pointsAwarded, alreadySolved }
  }, [])

  const resetDifficultyProgress = useCallback((difficulty: Difficulty) => {
    setState((prev) => {
      const dropIds = new Set(CHALLENGES.filter((c) => c.difficulty === difficulty).map((c) => c.id))
      const nextCompleted = prev.completedIds.filter((id) => !dropIds.has(id))
      const nextHints = prev.hintUsedIds.filter((id) => !dropIds.has(id))
      const nextHintStages: Partial<Record<string, 1 | 2>> = {}
      for (const [id, stage] of Object.entries(prev.hintStageById)) {
        if (!dropIds.has(id) && stage) nextHintStages[id] = stage
      }
      const nextBoard = recomputeOperatorLeaderboardEntry(
        prev.leaderboard,
        prev.operatorName,
        nextCompleted,
        nextHints,
        prev.attempts,
      )
      return {
        ...prev,
        completedIds: nextCompleted,
        hintUsedIds: nextHints,
        hintStageById: nextHintStages,
        currentLevelByDifficulty: {
          ...prev.currentLevelByDifficulty,
          [difficulty]: 0,
        },
        activityLog: prev.activityLog.filter((item) => item.difficulty !== difficulty),
        leaderboard: nextBoard,
      }
    })
    setActiveLabChallenge((prev) => (prev?.difficulty === difficulty ? null : prev))
  }, [])

  const resetAllProgress = useCallback(() => {
    setState((prev) => ({
      ...EMPTY_STATE,
      operatorName: prev.operatorName,
      settings: prev.settings,
    }))
    setActiveLabChallenge(null)
    try {
      for (const diff of DIFFICULTIES) {
        localStorage.removeItem(`currentLevel-${diff}`)
      }
      localStorage.removeItem('leaderboard')
    } catch {
      // ignore
    }
  }, [])

  const clearLeaderboard = useCallback(() => {
    setState((prev) => ({ ...prev, leaderboard: [] }))
    try {
      localStorage.removeItem('leaderboard')
    } catch {
      // ignore
    }
  }, [])

  const updateSettings = useCallback((partial: Partial<AppSettings>) => {
    setState((prev) => ({
      ...prev,
      settings: { ...prev.settings, ...partial },
    }))
  }, [])

  const exportProgressJson = useCallback(() => {
    return JSON.stringify(stateRef.current, null, 2)
  }, [])

  const importProgressJson = useCallback((jsonText: string): { ok: boolean; error?: string } => {
    const result = parseBackupJson(jsonText, stateRef.current)
    if (!result.ok) return result
    setState(result.state)
    return { ok: true }
  }, [])

  const setLabHandoff = useCallback((handoff: LabHandoff | null) => {
    setLabHandoffState(handoff)
    if (!handoff) return
    if (
      handoff.challengeId &&
      handoff.challengeDifficulty &&
      handoff.challengeLevel &&
      handoff.challengeTitle &&
      handoff.text
    ) {
      setActiveLabChallenge({
        id: handoff.challengeId,
        difficulty: handoff.challengeDifficulty,
        level: handoff.challengeLevel,
        title: handoff.challengeTitle,
        algorithm: handoff.algorithm ?? 'caesar',
        ciphertext: handoff.text,
      })
    } else if (handoff.text) {
      setActiveLabChallenge(null)
    }
  }, [])

  const consumeLabHandoff = useCallback((): LabHandoff | null => {
    const current = labHandoff
    if (current) setLabHandoffState(null)
    return current
  }, [labHandoff])

  const earnedAchievements = useMemo(
    () => computeAchievements(state.completedIds, state.hintUsedIds),
    [state.completedIds, state.hintUsedIds],
  )

  const totalScore = useMemo(
    () => computeScore(state.completedIds, state.hintUsedIds),
    [state.completedIds, state.hintUsedIds],
  )

  const successRate = useMemo(() => {
    if (state.attempts.total === 0) return null
    return Math.round((state.attempts.correct / state.attempts.total) * 100)
  }, [state.attempts])

  const operatorRank = useMemo(() => {
    if (state.leaderboard.length === 0) return null
    const handle = (state.operatorName || 'Anonymous').toLowerCase()
    const sorted = [...state.leaderboard].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount
      return b.accuracy - a.accuracy
    })
    const idx = sorted.findIndex((e) => e.name.toLowerCase() === handle)
    return idx >= 0 ? idx + 1 : null
  }, [state.leaderboard, state.operatorName])

  const value: AppContextValue = {
    state,
    activeDifficulty,
    setActiveDifficulty,
    setOperatorName,
    markHintUsed,
    revealHintStep,
    recordChallengeAttempt,
    setCurrentLevel,
    resetDifficultyProgress,
    resetAllProgress,
    clearLeaderboard,
    updateSettings,
    exportProgressJson,
    importProgressJson,
    labHandoff,
    setLabHandoff,
    consumeLabHandoff,
    activeLabChallenge,
    setActiveLabChallenge,
    earnedAchievements,
    totalScore,
    successRate,
    operatorRank,
  }

  return <AppContext.Provider value={value}>{children}</AppContext.Provider>
}

// eslint-disable-next-line react-refresh/only-export-components
export function useApp() {
  const ctx = useContext(AppContext)
  if (!ctx) throw new Error('useApp must be used inside <AppProvider>.')
  return ctx
}
