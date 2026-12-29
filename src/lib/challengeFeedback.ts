import type { Challenge, VerificationSpec } from '@/data/challenges'

export function getCipherGuidance(kind: VerificationSpec['kind']): string {
  switch (kind) {
    case 'caesar':
      return 'Double-check your Caesar shift direction and wraparound past A or Z.'
    case 'rot13':
      return 'Apply ROT13 once more to each letter (A maps to N, wrapping around the alphabet).'
    case 'atbash':
      return 'Check each mirrored letter pair (A swaps with Z, B with Y, and so on).'
    case 'vigenere':
      return 'Check the repeating keyword alignment — advance the key only on letters, not spaces.'
    case 'morse':
      return 'Recheck the dot-dash table for each space-separated group.'
    case 'binary':
      return 'Verify each 8-bit binary byte converts to the right ASCII character.'
    case 'hex':
      return 'Verify each two-digit hexadecimal pair converts to the right ASCII character.'
    case 'decimal':
      return 'Check that each decimal byte code maps to the right ASCII character.'
    case 'base64':
      return 'Check the Base64 decoding — including any trailing "=" padding characters.'
    case 'atbash-then-caesar':
      return 'Reverse the outer Caesar shift first, then mirror each letter with Atbash.'
    case 'caesar-then-atbash':
      return 'Mirror each letter with Atbash first, then reverse the inner Caesar shift.'
    case 'caesar-then-transposition':
      return 'Undo the columnar transposition grid first, then reverse the Caesar shift.'
    case 'hex-shift':
      return 'Convert each hex pair to decimal, subtract the fixed offset, then map to A–Z.'
    case 'hex-caesar':
      return 'Convert each hex pair to an ASCII letter first, then reverse the Caesar shift.'
    case 'hex-reverse':
      return 'Convert each hex pair to an ASCII letter, then mirror it across A–Z.'
    case 'hex-pattern':
      return 'Convert each hex pair to a letter, then undo the position-based offset for each index.'
    case 'hex-atbash':
      return 'Convert each hex pair to decimal, subtract the base offset, then mirror across A–Z.'
    case 'strip-delimiter':
      return 'Remove the repeating separator symbol between characters and keep the remaining text.'
    case 'leetspeak':
      return 'Replace each substituted digit with its matching letter.'
  }
}

export function buildWrongAnswerFeedback(challenge: Challenge, cleanedUser: string): string {
  const notes: string[] = []

  if (cleanedUser.includes('  ')) {
    notes.push('Remove extra consecutive spaces.')
  }

  if (challenge.difficulty === 'beginner') {
    const expected = challenge.solution.trim()
    if (cleanedUser.length !== expected.length) {
      notes.push(`Expected ${expected.length} characters (you entered ${cleanedUser.length}).`)
    }
    const userWords = cleanedUser.split(/\s+/).length
    const expectedWords = expected.split(/\s+/).length
    if (userWords !== expectedWords) {
      notes.push(`Check word boundaries: expected ${expectedWords} word(s).`)
    }
  }

  notes.push(getCipherGuidance(challenge.verification.kind))
  return notes.join(' ')
}
