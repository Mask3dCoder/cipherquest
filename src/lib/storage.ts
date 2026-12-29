import {
  CHALLENGES,
  DIFFICULTIES,
  DIFFICULTY_META,
  type Difficulty,
} from '@/data/challenges'

export interface ActivityItem {
  id: string
  challengeId: string
  difficulty: Difficulty
  level: number
  title: string
  cipherType: string
  timestamp: string
  usedHint: boolean
  points: number
}

export interface LeaderboardEntry {
  id: string
  name: string
  solvedCount: number
  score: number
  highestDifficulty: Difficulty
  highestLevel: number
  accuracy: number
  achievements: string[]
  lastActive: string
}

export interface AppSettings {
  reducedMotion: boolean
  groupSpacing: boolean
  showMetadata: boolean
}

export interface PersistedState {
  version: 3
  operatorName: string
  completedIds: string[]
  hintUsedIds: string[]
  hintStageById: Partial<Record<string, 1 | 2>>
  currentLevelByDifficulty: Record<Difficulty, number>
  attempts: { total: number; correct: number }
  activityLog: ActivityItem[]
  leaderboard: LeaderboardEntry[]
  settings: AppSettings
}

export interface StorageLike {
  getItem: (key: string) => string | null
  setItem: (key: string, value: string) => void
  removeItem: (key: string) => void
}

export const STORAGE_KEY_V2 = 'cipherquest_state_v2'
export const STORAGE_KEY = 'cipherquest_state_v3'
export const MAX_BACKUP_BYTES = 512 * 1024 // 512 KB

export const DEFAULT_SETTINGS: AppSettings = {
  reducedMotion: false,
  groupSpacing: true,
  showMetadata: true,
}

export const EMPTY_STATE: PersistedState = {
  version: 3,
  operatorName: '',
  completedIds: [],
  hintUsedIds: [],
  hintStageById: {},
  currentLevelByDifficulty: {
    beginner: 0,
    intermediate: 0,
    advanced: 0,
    expert: 0,
  },
  attempts: { total: 0, correct: 0 },
  activityLog: [],
  leaderboard: [],
  settings: DEFAULT_SETTINGS,
}

const DIFFICULTY_RANK: Record<Difficulty, number> = {
  beginner: 1,
  intermediate: 2,
  advanced: 3,
  expert: 4,
}

const VALID_CHALLENGE_IDS = new Set(CHALLENGES.map((c) => c.id))
const CHALLENGE_BY_ID = new Map(CHALLENGES.map((c) => [c.id, c]))

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function isDifficulty(value: unknown): value is Difficulty {
  return typeof value === 'string' && DIFFICULTIES.includes(value as Difficulty)
}

function dedupeValidIds(raw: unknown): string[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  for (const item of raw) {
    if (typeof item === 'string' && VALID_CHALLENGE_IDS.has(item)) {
      seen.add(item)
    }
  }
  return Array.from(seen)
}

function sanitizeHintStageMap(raw: unknown, fallbackHintIds: string[] = []): Record<string, 1 | 2> {
  const result: Record<string, 1 | 2> = {}
  if (isRecord(raw)) {
    for (const [key, val] of Object.entries(raw)) {
      if (!VALID_CHALLENGE_IDS.has(key)) continue
      if (val === 1 || val === 2) {
        result[key] = val
      } else if (typeof val === 'number' && Number.isFinite(val) && val >= 1) {
        result[key] = val >= 2 ? 2 : 1
      }
    }
  }
  for (const id of fallbackHintIds) {
    if (VALID_CHALLENGE_IDS.has(id) && !result[id]) {
      result[id] = 1
    }
  }
  return result
}

function sanitizeLevelMap(raw: unknown): Record<Difficulty, number> {
  const result = { ...EMPTY_STATE.currentLevelByDifficulty }
  if (!isRecord(raw)) return result
  for (const diff of DIFFICULTIES) {
    const val = raw[diff]
    const maxIndex = DIFFICULTY_META[diff].count - 1
    if (typeof val === 'number' && Number.isFinite(val)) {
      result[diff] = Math.min(Math.max(0, Math.trunc(val)), maxIndex)
    }
  }
  return result
}

function sanitizeAttempts(raw: unknown): { total: number; correct: number } {
  if (!isRecord(raw)) return { ...EMPTY_STATE.attempts }
  const total =
    typeof raw.total === 'number' && Number.isFinite(raw.total)
      ? Math.max(0, Math.trunc(raw.total))
      : 0
  const correctRaw =
    typeof raw.correct === 'number' && Number.isFinite(raw.correct)
      ? Math.max(0, Math.trunc(raw.correct))
      : 0
  return { total, correct: Math.min(correctRaw, total) }
}

function sanitizeSettings(raw: unknown): AppSettings {
  if (!isRecord(raw)) return { ...DEFAULT_SETTINGS }
  return {
    reducedMotion:
      typeof raw.reducedMotion === 'boolean' ? raw.reducedMotion : DEFAULT_SETTINGS.reducedMotion,
    groupSpacing:
      typeof raw.groupSpacing === 'boolean' ? raw.groupSpacing : DEFAULT_SETTINGS.groupSpacing,
    showMetadata:
      typeof raw.showMetadata === 'boolean' ? raw.showMetadata : DEFAULT_SETTINGS.showMetadata,
  }
}

function sanitizeActivityLog(raw: unknown): ActivityItem[] {
  if (!Array.isArray(raw)) return []
  const clean: ActivityItem[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    if (typeof item.challengeId !== 'string' || !VALID_CHALLENGE_IDS.has(item.challengeId)) continue
    const diff = isDifficulty(item.difficulty)
      ? item.difficulty
      : CHALLENGE_BY_ID.get(item.challengeId)!.difficulty
    clean.push({
      id: typeof item.id === 'string' && item.id ? item.id : `${item.challengeId}-${clean.length}`,
      challengeId: item.challengeId,
      difficulty: diff,
      level: typeof item.level === 'number' && Number.isFinite(item.level) ? Math.max(1, Math.trunc(item.level)) : 1,
      title: typeof item.title === 'string' ? item.title.slice(0, 80) : CHALLENGE_BY_ID.get(item.challengeId)!.title,
      cipherType:
        typeof item.cipherType === 'string'
          ? item.cipherType.slice(0, 40)
          : CHALLENGE_BY_ID.get(item.challengeId)!.cipherType,
      timestamp: typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
      usedHint: Boolean(item.usedHint),
      points: typeof item.points === 'number' && Number.isFinite(item.points) ? Math.max(0, Math.trunc(item.points)) : 0,
    })
    if (clean.length >= 20) break
  }
  return clean
}

function sanitizeLeaderboard(raw: unknown): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return []
  const seen = new Set<string>()
  const clean: LeaderboardEntry[] = []
  for (const item of raw) {
    if (!isRecord(item)) continue
    const name = typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 32) : 'Anonymous'
    const key = name.toLowerCase()
    if (seen.has(key)) continue
    seen.add(key)

    const highestDifficulty: Difficulty = isDifficulty(item.highestDifficulty)
      ? item.highestDifficulty
      : 'beginner'
    const highestLevel =
      typeof item.highestLevel === 'number' && Number.isFinite(item.highestLevel)
        ? Math.min(Math.max(1, Math.trunc(item.highestLevel)), DIFFICULTY_META[highestDifficulty].count)
        : 1
    const solvedCount =
      typeof item.solvedCount === 'number' && Number.isFinite(item.solvedCount)
        ? Math.min(Math.max(0, Math.trunc(item.solvedCount)), CHALLENGES.length)
        : 0
    const score =
      typeof item.score === 'number' && Number.isFinite(item.score)
        ? Math.max(0, Math.trunc(item.score))
        : 0
    const accuracy =
      typeof item.accuracy === 'number' && Number.isFinite(item.accuracy)
        ? Math.min(100, Math.max(0, Math.round(item.accuracy)))
        : 0
    const achievements = Array.isArray(item.achievements)
      ? item.achievements.filter((a): a is string => typeof a === 'string').slice(0, 12)
      : []

    clean.push({
      id: typeof item.id === 'string' && item.id ? item.id : `op-${key}`,
      name,
      solvedCount,
      score,
      highestDifficulty,
      highestLevel,
      accuracy,
      achievements,
      lastActive: typeof item.lastActive === 'string' ? item.lastActive : new Date().toISOString(),
    })
  }
  return clean
}

export interface AchievementProgress {
  name: string
  requirement: string
  unlocked: boolean
  current: number
  target: number
  progressLabel: string
}

export function computeAchievementProgress(
  completedIds: string[],
  hintUsedIds: string[],
): AchievementProgress[] {
  const completedSet = new Set(completedIds)
  const hintSet = new Set(hintUsedIds)
  const noHintSolves = completedIds.filter((id) => !hintSet.has(id)).length
  const solvedTypes = new Set(
    completedIds
      .map((id) => CHALLENGE_BY_ID.get(id)?.cipherType)
      .filter((t): t is string => Boolean(t)),
  ).size

  const buildTier = (diff: Difficulty, name: string, requirement: string): AchievementProgress => {
    const tierIds = CHALLENGES.filter((c) => c.difficulty === diff).map((c) => c.id)
    const current = tierIds.filter((id) => completedSet.has(id)).length
    const target = tierIds.length
    return {
      name,
      requirement,
      unlocked: current === target,
      current,
      target,
      progressLabel: `${current} of ${target} solved`,
    }
  }

  return [
    {
      name: 'First Crack',
      requirement: 'Solve any 1 challenge.',
      unlocked: completedIds.length >= 1,
      current: Math.min(1, completedIds.length),
      target: 1,
      progressLabel: `${Math.min(1, completedIds.length)} of 1 solved`,
    },
    buildTier('beginner', 'Beginner Cleared', 'Solve all 5 Beginner challenges.'),
    buildTier('intermediate', 'Intermediate Cleared', 'Solve all 10 Intermediate challenges.'),
    buildTier('advanced', 'Advanced Cleared', 'Solve all 15 Advanced challenges.'),
    buildTier('expert', 'Expert Cleared', 'Solve all 20 Expert challenges.'),
    {
      name: 'Blind Analyst',
      requirement: 'Solve 3 challenges without using a hint.',
      unlocked: noHintSolves >= 3,
      current: Math.min(3, noHintSolves),
      target: 3,
      progressLabel: `${Math.min(3, noHintSolves)} of 3 without hints`,
    },
    {
      name: 'Cipher Polyglot',
      requirement: 'Solve 4 distinct cipher types.',
      unlocked: solvedTypes >= 4,
      current: Math.min(4, solvedTypes),
      target: 4,
      progressLabel: `${Math.min(4, solvedTypes)} of 4 cipher types`,
    },
    {
      name: 'Signal Veteran',
      requirement: 'Solve 25 total challenges.',
      unlocked: completedIds.length >= 25,
      current: Math.min(25, completedIds.length),
      target: 25,
      progressLabel: `${Math.min(25, completedIds.length)} of 25 solved`,
    },
    {
      name: 'Master Cryptanalyst',
      requirement: 'Solve all 50 CipherQuest challenges.',
      unlocked: completedIds.length === CHALLENGES.length,
      current: completedIds.length,
      target: CHALLENGES.length,
      progressLabel: `${completedIds.length} of ${CHALLENGES.length} solved`,
    },
  ]
}

export function computeAchievements(completedIds: string[], hintUsedIds: string[]): string[] {
  const completedSet = new Set(completedIds)
  const hintSet = new Set(hintUsedIds)
  const badges: string[] = []
  if (completedIds.length >= 1) badges.push('First Crack')

  for (const diff of DIFFICULTIES) {
    const tierIds = CHALLENGES.filter((c) => c.difficulty === diff).map((c) => c.id)
    if (tierIds.every((id) => completedSet.has(id))) {
      badges.push(`${DIFFICULTY_META[diff].label} Cleared`)
    }
  }

  const noHintSolves = completedIds.filter((id) => !hintSet.has(id))
  if (noHintSolves.length >= 3) badges.push('Blind Analyst')

  const solvedTypes = new Set(
    completedIds
      .map((id) => CHALLENGE_BY_ID.get(id)?.cipherType)
      .filter((t): t is string => Boolean(t)),
  )
  if (solvedTypes.size >= 4) badges.push('Cipher Polyglot')
  if (completedIds.length >= 25) badges.push('Signal Veteran')
  if (completedIds.length === CHALLENGES.length) badges.push('Master Cryptanalyst')
  return badges
}

export function computeScore(completedIds: string[], hintUsedIds: string[]): number {
  const hintSet = new Set(hintUsedIds)
  let total = 0
  for (const id of completedIds) {
    const ch = CHALLENGE_BY_ID.get(id)
    if (!ch) continue
    const base = DIFFICULTY_META[ch.difficulty].pointsPerChallenge
    total += hintSet.has(id) ? Math.round(base * 0.8) : base
  }
  return total
}

export function highestSolved(completedIds: string[]): { difficulty: Difficulty; level: number } {
  let bestDiff: Difficulty = 'beginner'
  let bestLevel = 0
  for (const id of completedIds) {
    const ch = CHALLENGE_BY_ID.get(id)
    if (!ch) continue
    if (
      DIFFICULTY_RANK[ch.difficulty] > DIFFICULTY_RANK[bestDiff] ||
      (DIFFICULTY_RANK[ch.difficulty] === DIFFICULTY_RANK[bestDiff] && ch.level > bestLevel)
    ) {
      bestDiff = ch.difficulty
      bestLevel = ch.level
    }
  }
  return { difficulty: bestDiff, level: bestLevel }
}

export function recomputeOperatorLeaderboardEntry(
  board: LeaderboardEntry[],
  operatorName: string,
  completedIds: string[],
  hintUsedIds: string[],
  attempts: { total: number; correct: number },
  lastActive = new Date().toISOString(),
): LeaderboardEntry[] {
  const handle = operatorName.trim() || 'Anonymous'
  const key = handle.toLowerCase()
  const existingIdx = board.findIndex((entry) => entry.name.toLowerCase() === key)

  // If operator has no completed challenges left, drop their active row cleanly.
  if (completedIds.length === 0) {
    if (existingIdx < 0) return board
    return board.filter((_, idx) => idx !== existingIdx)
  }

  const best = highestSolved(completedIds)
  const score = computeScore(completedIds, hintUsedIds)
  const achievements = computeAchievements(completedIds, hintUsedIds)
  const accuracy = attempts.total > 0 ? Math.round((attempts.correct / attempts.total) * 100) : 0

  const updated: LeaderboardEntry = {
    id: existingIdx >= 0 ? board[existingIdx].id : `op-${key}`,
    name: handle,
    solvedCount: completedIds.length,
    score,
    highestDifficulty: best.difficulty,
    highestLevel: best.level,
    accuracy,
    achievements,
    lastActive,
  }

  const next = [...board]
  if (existingIdx >= 0) {
    next[existingIdx] = updated
  } else {
    next.push(updated)
  }
  return next
}

export function hasSavedProgress(state: PersistedState): boolean {
  return (
    state.completedIds.length > 0 ||
    state.hintUsedIds.length > 0 ||
    state.attempts.total > 0 ||
    state.activityLog.length > 0 ||
    state.leaderboard.length > 0
  )
}

export function loadPersistedState(storage: StorageLike): PersistedState {
  try {
    const rawV3 = storage.getItem(STORAGE_KEY)
    if (rawV3) {
      const parsed: unknown = JSON.parse(rawV3)
      if (!isRecord(parsed)) return EMPTY_STATE
      const hintUsedIds = dedupeValidIds(parsed.hintUsedIds)
      return {
        version: 3,
        operatorName: typeof parsed.operatorName === 'string' ? parsed.operatorName.trim().slice(0, 32) : '',
        completedIds: dedupeValidIds(parsed.completedIds),
        hintUsedIds,
        hintStageById: sanitizeHintStageMap(parsed.hintStageById, hintUsedIds),
        currentLevelByDifficulty: sanitizeLevelMap(parsed.currentLevelByDifficulty),
        attempts: sanitizeAttempts(parsed.attempts),
        activityLog: sanitizeActivityLog(parsed.activityLog),
        leaderboard: sanitizeLeaderboard(parsed.leaderboard),
        settings: sanitizeSettings(parsed.settings),
      }
    }

    const rawV2 = storage.getItem(STORAGE_KEY_V2)
    if (rawV2) {
      const parsed: unknown = JSON.parse(rawV2)
      if (!isRecord(parsed)) return EMPTY_STATE
      const hintUsedIds = dedupeValidIds(parsed.hintUsedIds)
      return {
        version: 3,
        operatorName: typeof parsed.operatorName === 'string' ? parsed.operatorName.trim().slice(0, 32) : '',
        completedIds: dedupeValidIds(parsed.completedIds),
        hintUsedIds,
        hintStageById: sanitizeHintStageMap(undefined, hintUsedIds),
        currentLevelByDifficulty: sanitizeLevelMap(parsed.currentLevelByDifficulty),
        attempts: sanitizeAttempts(parsed.attempts),
        activityLog: sanitizeActivityLog(parsed.activityLog),
        leaderboard: sanitizeLeaderboard(parsed.leaderboard),
        settings: sanitizeSettings(parsed.settings),
      }
    }

    // Legacy migration from original CipherQuest keys (`currentLevel-*`, `leaderboard`)
    const completedSet = new Set<string>()
    const currentLevelByDifficulty: Record<Difficulty, number> = {
      ...EMPTY_STATE.currentLevelByDifficulty,
    }
    let hasLegacy = false

    for (const diff of DIFFICULTIES) {
      const savedRaw = storage.getItem(`currentLevel-${diff}`)
      if (!savedRaw) continue
      const savedLevel = parseInt(savedRaw, 10)
      if (!Number.isNaN(savedLevel) && savedLevel > 0) {
        hasLegacy = true
        const tierChallenges = CHALLENGES.filter((c) => c.difficulty === diff)
        const clamped = Math.min(savedLevel, tierChallenges.length)
        currentLevelByDifficulty[diff] = Math.min(clamped, tierChallenges.length - 1)
        for (let i = 0; i < clamped; i++) {
          completedSet.add(tierChallenges[i].id)
        }
      }
    }

    const legacyBoardRaw = storage.getItem('leaderboard')
    let migratedBoard: LeaderboardEntry[] = []
    if (legacyBoardRaw) {
      let legacyArr: unknown
      try {
        legacyArr = JSON.parse(legacyBoardRaw)
      } catch {
        legacyArr = null
      }
      if (Array.isArray(legacyArr) && legacyArr.length > 0) {
        hasLegacy = true
        const grouped = new Map<string, LeaderboardEntry>()
        for (const item of legacyArr) {
          if (!isRecord(item)) continue
          const name =
            typeof item.name === 'string' && item.name.trim()
              ? item.name.trim().slice(0, 32)
              : 'Anonymous'
          const diff: Difficulty = isDifficulty(item.difficulty) ? item.difficulty : 'beginner'
          const rawLvl = typeof item.level === 'number' && Number.isFinite(item.level) ? Math.trunc(item.level) : 1
          const lvl = Math.min(Math.max(1, rawLvl), DIFFICULTY_META[diff].count)
          const key = name.toLowerCase()
          const existing = grouped.get(key)
          if (!existing) {
            grouped.set(key, {
              id: `legacy-${key}`,
              name,
              solvedCount: 1,
              score: DIFFICULTY_META[diff].pointsPerChallenge,
              highestDifficulty: diff,
              highestLevel: lvl,
              accuracy: 100,
              achievements: ['First Crack'],
              lastActive:
                typeof item.timestamp === 'string' ? item.timestamp : new Date().toISOString(),
            })
          } else {
            existing.solvedCount += 1
            existing.score += DIFFICULTY_META[diff].pointsPerChallenge
            if (
              DIFFICULTY_RANK[diff] > DIFFICULTY_RANK[existing.highestDifficulty] ||
              (DIFFICULTY_RANK[diff] === DIFFICULTY_RANK[existing.highestDifficulty] &&
                lvl > existing.highestLevel)
            ) {
              existing.highestDifficulty = diff
              existing.highestLevel = lvl
            }
          }
        }
        migratedBoard = Array.from(grouped.values())
      }
    }

    if (hasLegacy) {
      const completedIds = Array.from(completedSet)
      return {
        ...EMPTY_STATE,
        completedIds,
        currentLevelByDifficulty,
        leaderboard: migratedBoard,
        attempts: { total: completedIds.length, correct: completedIds.length },
      }
    }
  } catch {
    // Ignore malformed localStorage gracefully
  }
  return EMPTY_STATE
}

export function parseBackupJson(
  jsonText: string,
  fallback: PersistedState,
): { ok: true; state: PersistedState } | { ok: false; error: string } {
  if (new TextEncoder().encode(jsonText).byteLength > MAX_BACKUP_BYTES) {
    return { ok: false, error: 'Backup file exceeds the 512 KB limit.' }
  }

  let parsed: unknown
  try {
    parsed = JSON.parse(jsonText)
  } catch {
    return { ok: false, error: 'Failed to parse JSON. Check the file contents and try again.' }
  }

  if (!isRecord(parsed) || !Array.isArray(parsed.completedIds)) {
    return { ok: false, error: 'Invalid backup format: expected a CipherQuest JSON export.' }
  }

  const completedIds = dedupeValidIds(parsed.completedIds)
  const hintUsedIds = dedupeValidIds(parsed.hintUsedIds)
  const nextState: PersistedState = {
    version: 3,
    operatorName:
      typeof parsed.operatorName === 'string'
        ? parsed.operatorName.trim().slice(0, 32)
        : fallback.operatorName,
    completedIds,
    hintUsedIds,
    hintStageById: sanitizeHintStageMap(parsed.hintStageById, hintUsedIds),
    currentLevelByDifficulty: sanitizeLevelMap(parsed.currentLevelByDifficulty),
    attempts: isRecord(parsed.attempts) ? sanitizeAttempts(parsed.attempts) : fallback.attempts,
    activityLog: Array.isArray(parsed.activityLog)
      ? sanitizeActivityLog(parsed.activityLog)
      : fallback.activityLog,
    leaderboard: Array.isArray(parsed.leaderboard)
      ? sanitizeLeaderboard(parsed.leaderboard)
      : fallback.leaderboard,
    settings: isRecord(parsed.settings) ? sanitizeSettings(parsed.settings) : fallback.settings,
  }

  return { ok: true, state: nextState }
}
