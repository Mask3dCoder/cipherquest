import { describe, expect, it } from 'vitest'
import { CHALLENGES } from '@/data/challenges'
import { computeScore, type StorageLike } from '../storage'
import {
  LAB_SESSION_KEY,
  loadActiveLabChallenge,
  saveActiveLabChallenge,
  shouldChargeLabHint,
  type ActiveLabChallenge,
} from '../labSession'

function createMemoryStorage(): StorageLike {
  const map = new Map<string, string>()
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

function toSession(challengeId: string): ActiveLabChallenge {
  const ch = CHALLENGES.find((c) => c.id === challengeId)!
  return {
    id: ch.id,
    difficulty: ch.difficulty,
    level: ch.level,
    title: ch.title,
    algorithm: ch.labAlgorithm ?? 'caesar',
    ciphertext: ch.encryptedMessage,
  }
}

describe('persistent lab challenge session & hint charging', () => {
  it('persists and restores active challenge across reloads and clears on null', () => {
    const storage = createMemoryStorage()
    const caesar = toSession('beginner-1')

    saveActiveLabChallenge(storage, caesar)
    expect(loadActiveLabChallenge(storage)).toEqual(caesar)

    saveActiveLabChallenge(storage, null)
    expect(loadActiveLabChallenge(storage)).toBeNull()
  })

  it('rejects malformed or unknown challenge entries cleanly', () => {
    const storage = createMemoryStorage()
    storage.setItem(LAB_SESSION_KEY, '{not json')
    expect(loadActiveLabChallenge(storage)).toBeNull()

    storage.setItem(LAB_SESSION_KEY, JSON.stringify({ id: 'does-not-exist', algorithm: 'caesar' }))
    expect(loadActiveLabChallenge(storage)).toBeNull()
  })

  it('charges Morse, Base64, and Caesar once when lab output is produced', () => {
    const morse = toSession('beginner-2')
    const base64 = toSession('advanced-8')
    const caesar = toSession('beginner-1')

    const hintUsedIds: string[] = []

    for (const session of [morse, base64, caesar]) {
      const firstRun = shouldChargeLabHint({
        session,
        inputCiphertext: session.ciphertext,
        producedOutput: true,
        completedIds: [],
        hintUsedIds,
      })
      expect(firstRun).toEqual({ charge: true, challengeId: session.id })
      hintUsedIds.push(firstRun.challengeId!)

      const secondRun = shouldChargeLabHint({
        session,
        inputCiphertext: session.ciphertext,
        producedOutput: true,
        completedIds: [],
        hintUsedIds,
      })
      expect(secondRun).toEqual({ charge: false, challengeId: null })
    }

    expect(computeScore(['beginner-2'], hintUsedIds)).toBe(80)
    expect(computeScore(['advanced-8'], hintUsedIds)).toBe(280)
    expect(computeScore(['beginner-1'], hintUsedIds)).toBe(80)
    expect(computeScore(['beginner-2', 'advanced-8', 'beginner-1'], hintUsedIds)).toBe(440)
  })

  it('does not charge on failed runs, unrelated ciphertext, or already-solved challenges', () => {
    const caesar = toSession('beginner-1')
    const base64 = toSession('advanced-8')

    expect(
      shouldChargeLabHint({
        session: caesar,
        inputCiphertext: caesar.ciphertext,
        producedOutput: false,
        completedIds: [],
        hintUsedIds: [],
      }),
    ).toEqual({ charge: false, challengeId: null })

    expect(
      shouldChargeLabHint({
        session: caesar,
        inputCiphertext: 'UNRELATED TEXT',
        producedOutput: true,
        completedIds: [],
        hintUsedIds: [],
      }),
    ).toEqual({ charge: false, challengeId: null })

    expect(
      shouldChargeLabHint({
        session: base64,
        inputCiphertext: base64.ciphertext,
        producedOutput: true,
        completedIds: ['advanced-8'],
        hintUsedIds: [],
      }),
    ).toEqual({ charge: false, challengeId: null })

    expect(computeScore(['advanced-8'], [])).toBe(350)
  })
})
