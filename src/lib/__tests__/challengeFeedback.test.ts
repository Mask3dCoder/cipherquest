import { describe, expect, it } from 'vitest'
import { CHALLENGES, type VerificationSpec } from '@/data/challenges'
import { buildWrongAnswerFeedback } from '../challengeFeedback'

const SHIFT_KINDS = new Set<VerificationSpec['kind']>([
  'caesar',
  'atbash-then-caesar',
  'caesar-then-atbash',
  'caesar-then-transposition',
  'hex-caesar',
])

describe('wrong-answer feedback rules', () => {
  it('allows length and word-count clues in Beginner while avoiding bogus shift copy', () => {
    const morse = CHALLENGES.find((c) => c.id === 'beginner-2')!
    const morseMsg = buildWrongAnswerFeedback(morse, 'HI')
    expect(morseMsg).toContain('Expected 5 characters')
    expect(morseMsg).not.toMatch(/shift/i)

    const atbash = CHALLENGES.find((c) => c.id === 'beginner-3')!
    const atbashMsg = buildWrongAnswerFeedback(atbash, 'WRONG')
    expect(atbashMsg).not.toMatch(/shift/i)
  })

  it('never leaks expected length or word count outside Beginner', () => {
    const nonBeginner = CHALLENGES.filter((c) => c.difficulty !== 'beginner')
    expect(nonBeginner.length).toBe(45)

    for (const challenge of nonBeginner) {
      const msg = buildWrongAnswerFeedback(challenge, 'X')
      expect(msg, `${challenge.id} leaked character count`).not.toMatch(/expected \d+ character/i)
      expect(msg, `${challenge.id} leaked word count`).not.toMatch(/expected \d+ word/i)
      expect(msg, `${challenge.id} leaked length match`).not.toMatch(/length and word count match/i)
    }
  })

  it('never mentions shifts on non-shift ciphers across all 50 challenges', () => {
    for (const challenge of CHALLENGES) {
      if (SHIFT_KINDS.has(challenge.verification.kind)) continue
      const msg = buildWrongAnswerFeedback(challenge, 'WRONG')
      expect(msg, `${challenge.id} (${challenge.verification.kind}) mentioned shift`).not.toMatch(
        /shift/i,
      )
    }
  })

  it('still reminds users to remove consecutive spaces when present', () => {
    const intermediate = CHALLENGES.find((c) => c.id === 'intermediate-1')!
    expect(buildWrongAnswerFeedback(intermediate, 'HELLO  WORLD')).toContain(
      'Remove extra consecutive spaces.',
    )
  })
})
