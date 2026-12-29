import { describe, expect, it } from 'vitest'
import { CHALLENGES, getChallengesByDifficulty, type Challenge } from '../challenges'
import {
  atbash,
  base64Decode,
  binaryDecode,
  caesarDecrypt,
  columnarTranspositionDecrypt,
  decimalAsciiDecode,
  hexDecode,
  morseDecode,
  rot13,
  vigenereDecrypt,
} from '@/lib/crypto'

function solveChallenge(ch: Challenge): string {
  const { encryptedMessage: msg, verification: v } = ch
  switch (v.kind) {
    case 'caesar':
      return caesarDecrypt(msg, v.shift)
    case 'rot13':
      return rot13(msg)
    case 'atbash':
      return atbash(msg)
    case 'vigenere':
      return vigenereDecrypt(msg, v.key)
    case 'morse':
      return morseDecode(msg)
    case 'binary':
      return binaryDecode(msg)
    case 'hex':
      return hexDecode(msg)
    case 'decimal':
      return decimalAsciiDecode(msg)
    case 'base64':
      return base64Decode(msg)
    case 'atbash-then-caesar':
      return atbash(caesarDecrypt(msg, v.shift))
    case 'caesar-then-atbash':
      return caesarDecrypt(atbash(msg), v.shift)
    case 'caesar-then-transposition':
      return caesarDecrypt(columnarTranspositionDecrypt(msg, v.columns), v.shift)
    case 'hex-shift':
      return msg
        .split(' ')
        .map((pair) => String.fromCharCode(65 + (parseInt(pair, 16) - v.offset)))
        .join('')
    case 'hex-caesar':
      return msg
        .split(' ')
        .map((pair) => {
          const alpha = parseInt(pair, 16) - 65
          return String.fromCharCode(65 + (((alpha - v.shift) % 26) + 26) % 26)
        })
        .join('')
    case 'hex-reverse':
      return msg
        .split(' ')
        .map((pair) => String.fromCharCode(65 + (25 - (parseInt(pair, 16) - 65))))
        .join('')
    case 'hex-pattern':
      return msg
        .split(' ')
        .map((pair, idx) => {
          const alpha = parseInt(pair, 16) - 65
          return String.fromCharCode(65 + (((alpha - (idx + 1)) % 26) + 26) % 26)
        })
        .join('')
    case 'hex-atbash':
      return msg
        .split(' ')
        .map((pair) => String.fromCharCode(65 + (25 - (parseInt(pair, 16) - 130))))
        .join('')
    case 'strip-delimiter':
      return msg.split(v.delimiter).join('')
    case 'leetspeak':
      return msg
        .split('')
        .map((c) => v.map[c] ?? c)
        .join('')
  }
}

describe('CipherQuest 50-challenge integrity', () => {
  it('preserves exact tier counts totaling 50 unique challenges', () => {
    expect(getChallengesByDifficulty('beginner')).toHaveLength(5)
    expect(getChallengesByDifficulty('intermediate')).toHaveLength(10)
    expect(getChallengesByDifficulty('advanced')).toHaveLength(15)
    expect(getChallengesByDifficulty('expert')).toHaveLength(20)
    expect(CHALLENGES).toHaveLength(50)

    const ids = new Set(CHALLENGES.map((c) => c.id))
    expect(ids.size).toBe(50)
  })

  it.each(CHALLENGES)('$id ($cipherType) mathematically decrypts to its solution', (challenge) => {
    expect(challenge.hint.trim().length).toBeGreaterThan(10)
    expect(challenge.encryptedMessage.trim().length).toBeGreaterThan(0)
    expect(solveChallenge(challenge).toUpperCase()).toBe(challenge.solution.toUpperCase())
  })
})
