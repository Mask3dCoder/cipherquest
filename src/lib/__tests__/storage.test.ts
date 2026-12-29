import { describe, expect, it } from 'vitest'
import {
  EMPTY_STATE,
  MAX_BACKUP_BYTES,
  STORAGE_KEY,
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
})
