import { CHALLENGES, type Difficulty } from '@/data/challenges'
import { ALGORITHM_MAP, type AlgorithmId } from '@/lib/crypto'
import type { StorageLike } from '@/lib/storage'

export const LAB_SESSION_KEY = 'cipherquest_lab_challenge_v1'

export interface ActiveLabChallenge {
  id: string
  difficulty: Difficulty
  level: number
  title: string
  algorithm: AlgorithmId
  ciphertext: string
}

const CHALLENGE_BY_ID = new Map(CHALLENGES.map((c) => [c.id, c]))

export function normalizeCiphertextForMatch(text: string): string {
  return text.trim().replace(/\s+/g, ' ')
}

export function matchesChallengeCiphertext(input: string, challengeCiphertext: string): boolean {
  const normInput = normalizeCiphertextForMatch(input)
  const normTarget = normalizeCiphertextForMatch(challengeCiphertext)
  if (!normInput || !normTarget) return false
  return normInput === normTarget || normInput.toUpperCase() === normTarget.toUpperCase()
}

function isAlgorithmId(value: unknown): value is AlgorithmId {
  return typeof value === 'string' && value in ALGORITHM_MAP
}

export function loadActiveLabChallenge(storage: StorageLike): ActiveLabChallenge | null {
  try {
    const raw = storage.getItem(LAB_SESSION_KEY)
    if (!raw) return null
    const parsed: unknown = JSON.parse(raw)
    if (typeof parsed !== 'object' || parsed === null || Array.isArray(parsed)) return null
    const record = parsed as Record<string, unknown>
    if (typeof record.id !== 'string') return null
    const challenge = CHALLENGE_BY_ID.get(record.id)
    if (!challenge) return null

    const algorithm: AlgorithmId = isAlgorithmId(record.algorithm)
      ? record.algorithm
      : challenge.labAlgorithm ?? 'caesar'

    return {
      id: challenge.id,
      difficulty: challenge.difficulty,
      level: challenge.level,
      title: challenge.title,
      algorithm,
      ciphertext: challenge.encryptedMessage,
    }
  } catch {
    return null
  }
}

export function saveActiveLabChallenge(
  storage: StorageLike,
  session: ActiveLabChallenge | null,
): void {
  try {
    if (!session) {
      storage.removeItem(LAB_SESSION_KEY)
      return
    }
    storage.setItem(LAB_SESSION_KEY, JSON.stringify(session))
  } catch {
    // Storage quota or privacy mode — keep working in-memory
  }
}

export function shouldChargeLabHint(params: {
  session: ActiveLabChallenge | null
  inputCiphertext: string
  producedOutput: boolean
  completedIds: string[]
  hintUsedIds: string[]
}): { charge: boolean; challengeId: string | null } {
  const { session, inputCiphertext, producedOutput, completedIds, hintUsedIds } = params
  if (!session || !producedOutput) return { charge: false, challengeId: null }
  if (!matchesChallengeCiphertext(inputCiphertext, session.ciphertext)) {
    return { charge: false, challengeId: null }
  }
  if (completedIds.includes(session.id) || hintUsedIds.includes(session.id)) {
    return { charge: false, challengeId: null }
  }
  return { charge: true, challengeId: session.id }
}
