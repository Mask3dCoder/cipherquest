import { describe, expect, it } from 'vitest'
import {
  EMPTY_STATE,
  MAX_BACKUP_BYTES,
  STORAGE_KEY,
  STORAGE_KEY_V2,
  computeAchievementProgress,
  computeScore,
  hasSavedProgress,
  loadPersistedState,
  parseBackupJson,
  recomputeOperatorLeaderboardEntry,
  type StorageLike,
} from '../storage'

function createMemoryStorage(initial: Record<string, string> = {}): StorageLike {
  const map = new Map<string, string>(Object.entries(initial))
  return {
    getItem: (key) => map.get(key) ?? null,
    setItem: (key, value) => {
      map.set(key, value)
    },
    removeItem: (key) => {
      map.delete(key)
    },
  }
}

describe('storage migration & backup reliability', () => {
  it('returns EMPTY_STATE when storage is empty or corrupted', () => {
    expect(loadPersistedState(createMemoryStorage())).toEqual(EMPTY_STATE)
    expect(
      loadPersistedState(createMemoryStorage({ [STORAGE_KEY]: '{not valid json' })),
    ).toEqual(EMPTY_STATE)
  })

  it('migrates legacy currentLevel-* and leaderboard keys cleanly', () => {
    const legacy = createMemoryStorage({
      'currentLevel-beginner': '3',
      'currentLevel-expert': '99',
      leaderboard: JSON.stringify([
        { name: 'alice', level: 2, difficulty: 'beginner', timestamp: '2025-05-01' },
        { name: 'Alice', level: 3, difficulty: 'beginner', timestamp: '2025-05-02' },
        { name: 'bob', level: 99, difficulty: 'intermediate', timestamp: '2025-05-03' },
      ]),
    })

    const state = loadPersistedState(legacy)
    expect(state.completedIds).toContain('beginner-1')
    expect(state.completedIds).toContain('beginner-2')
    expect(state.completedIds).toContain('beginner-3')
    // Expert clamped to 20 levels
    expect(state.currentLevelByDifficulty.expert).toBe(19)
    expect(state.completedIds).toHaveLength(23)

    // Case-insensitive grouping + clamped levels
    expect(state.leaderboard).toHaveLength(2)
    const alice = state.leaderboard.find((e) => e.name.toLowerCase() === 'alice')
    const bob = state.leaderboard.find((e) => e.name.toLowerCase() === 'bob')
    expect(alice?.solvedCount).toBe(2)
    expect(alice?.highestLevel).toBe(3)
    expect(bob?.highestLevel).toBe(10)
  })

  it('survives malformed legacy leaderboard JSON while keeping level migration', () => {
    const legacy = createMemoryStorage({
      'currentLevel-beginner': '2',
      leaderboard: '{broken',
    })
    const state = loadPersistedState(legacy)
    expect(state.completedIds).toEqual(['beginner-1', 'beginner-2'])
    expect(state.leaderboard).toEqual([])
  })

  it('deduplicates, sanitizes, and clamps backup JSON imports', () => {
    const backup = JSON.stringify({
      operatorName: '  analyst_01  ',
      completedIds: ['beginner-1', 'beginner-1', 'nonexistent-99'],
      hintUsedIds: ['beginner-1', 'beginner-1', 'invalid-id'],
      currentLevelByDifficulty: { beginner: 999, intermediate: -5 },
      attempts: { total: 3, correct: 10 },
      settings: { reducedMotion: true },
    })

    const res = parseBackupJson(backup, EMPTY_STATE)
    expect(res.ok).toBe(true)
    if (!res.ok) return
    expect(res.state.operatorName).toBe('analyst_01')
    expect(res.state.completedIds).toEqual(['beginner-1'])
    expect(res.state.hintUsedIds).toEqual(['beginner-1'])
    expect(res.state.currentLevelByDifficulty.beginner).toBe(4)
    expect(res.state.currentLevelByDifficulty.intermediate).toBe(0)
    // correct clamped <= total
    expect(res.state.attempts).toEqual({ total: 3, correct: 3 })
    expect(res.state.settings.reducedMotion).toBe(true)
    expect(res.state.settings.groupSpacing).toBe(true)
  })

  it('rejects malformed and oversized backup JSON payloads', () => {
    expect(parseBackupJson('{broken', EMPTY_STATE).ok).toBe(false)
    expect(parseBackupJson('{"operatorName":"x"}', EMPTY_STATE).ok).toBe(false)
    const oversized = JSON.stringify({
      completedIds: [],
      pad: 'x'.repeat(MAX_BACKUP_BYTES + 10),
    })
    const res = parseBackupJson(oversized, EMPTY_STATE)
    expect(res.ok).toBe(false)
    if (!res.ok) {
      expect(res.error).toMatch(/512 KB/)
    }
  })

  it('removes operator leaderboard row when all solves are reset', () => {
    const populated = recomputeOperatorLeaderboardEntry(
      [],
      'elliot',
      ['beginner-1', 'beginner-2'],
      ['beginner-2'],
      { total: 2, correct: 2 },
      '2026-01-01T00:00:00.000Z',
    )
    expect(populated).toHaveLength(1)
    expect(populated[0].score).toBe(180) // 100 + 80 (hint used)

    const cleared = recomputeOperatorLeaderboardEntry(
      populated,
      'elliot',
      [],
      [],
      { total: 2, correct: 2 },
    )
    expect(cleared).toHaveLength(0)
  })

  it('reports saved progress accurately for greeting state', () => {
    expect(hasSavedProgress(EMPTY_STATE)).toBe(false)
    expect(hasSavedProgress({ ...EMPTY_STATE, operatorName: 'elliot' })).toBe(false)
    expect(hasSavedProgress({ ...EMPTY_STATE, completedIds: ['beginner-1'] })).toBe(true)
    expect(hasSavedProgress({ ...EMPTY_STATE, hintUsedIds: ['beginner-1'] })).toBe(true)
    expect(hasSavedProgress({ ...EMPTY_STATE, attempts: { total: 1, correct: 0 } })).toBe(true)
    expect(
      hasSavedProgress({
        ...EMPTY_STATE,
        activityLog: [
          {
            id: 'a1',
            challengeId: 'beginner-1',
            difficulty: 'beginner',
            level: 1,
            title: 'First Intercept',
            cipherType: 'Caesar',
            timestamp: '2026-01-01T00:00:00.000Z',
            usedHint: false,
            points: 100,
          },
        ],
      }),
    ).toBe(true)
    expect(
      hasSavedProgress({
        ...EMPTY_STATE,
        leaderboard: [
          {
            id: 'op-elliot',
            name: 'elliot',
            solvedCount: 1,
            score: 100,
            highestDifficulty: 'beginner',
            highestLevel: 1,
            accuracy: 100,
            achievements: ['First Crack'],
            lastActive: '2026-01-01T00:00:00.000Z',
          },
        ],
      }),
    ).toBe(true)
  })

  it('applies -20% hint penalty in computeScore', () => {
    expect(computeScore(['beginner-1'], [])).toBe(100)
    expect(computeScore(['beginner-1'], ['beginner-1'])).toBe(80)
  })

  it('migrates v2 storage cleanly to v3 while keeping previously revealed hints visible', () => {
    const v2Storage = createMemoryStorage({
      [STORAGE_KEY_V2]: JSON.stringify({
        version: 2,
        operatorName: 'elliot',
        completedIds: ['beginner-1'],
        hintUsedIds: ['beginner-2'],
        currentLevelByDifficulty: { beginner: 1, intermediate: 0, advanced: 0, expert: 0 },
        attempts: { total: 2, correct: 1 },
        activityLog: [],
        leaderboard: [],
        settings: { reducedMotion: false, groupSpacing: true, showMetadata: true },
      }),
    })

    const migrated = loadPersistedState(v2Storage)
    expect(migrated.version).toBe(3)
    expect(migrated.operatorName).toBe('elliot')
    expect(migrated.completedIds).toEqual(['beginner-1'])
    expect(migrated.hintUsedIds).toEqual(['beginner-2'])
    expect(migrated.hintStageById).toEqual({ 'beginner-2': 1 })
  })

  it('persists hintStageById in v3 and supports importing v2 and v3 backups', () => {
    const v3Storage = createMemoryStorage({
      [STORAGE_KEY]: JSON.stringify({
        version: 3,
        completedIds: [],
        hintUsedIds: ['beginner-3'],
        hintStageById: { 'beginner-3': 2, 'invalid-id': 2 },
      }),
    })
    const loaded = loadPersistedState(v3Storage)
    expect(loaded.hintStageById).toEqual({ 'beginner-3': 2 })

    const v2Backup = parseBackupJson(
      JSON.stringify({ version: 2, completedIds: ['beginner-1'], hintUsedIds: ['beginner-1'] }),
      EMPTY_STATE,
    )
    expect(v2Backup.ok).toBe(true)
    if (v2Backup.ok) {
      expect(v2Backup.state.version).toBe(3)
      expect(v2Backup.state.hintStageById).toEqual({ 'beginner-1': 1 })
    }

    const v3Backup = parseBackupJson(
      JSON.stringify({
        version: 3,
        completedIds: [],
        hintUsedIds: ['beginner-3'],
        hintStageById: { 'beginner-3': 2 },
      }),
      EMPTY_STATE,
    )
    expect(v3Backup.ok).toBe(true)
    if (v3Backup.ok) {
      expect(v3Backup.state.hintStageById).toEqual({ 'beginner-3': 2 })
    }
  })

  it('computes locked and unlocked achievement progress accurately', () => {
    const progress = computeAchievementProgress(['beginner-1', 'beginner-2', 'beginner-3'], ['beginner-2'])
    const firstCrack = progress.find((a) => a.name === 'First Crack')!
    const polyglot = progress.find((a) => a.name === 'Cipher Polyglot')!
    const blind = progress.find((a) => a.name === 'Blind Analyst')!
    const beginner = progress.find((a) => a.name === 'Beginner Cleared')!

    expect(firstCrack.unlocked).toBe(true)
    expect(firstCrack.progressLabel).toBe('1 of 1 solved')
    expect(polyglot.unlocked).toBe(false)
    expect(polyglot.progressLabel).toBe('3 of 4 cipher types')
    expect(blind.unlocked).toBe(false)
    expect(blind.progressLabel).toBe('2 of 3 without hints')
    expect(beginner.unlocked).toBe(false)
    expect(beginner.progressLabel).toBe('3 of 5 solved')
  })
})
