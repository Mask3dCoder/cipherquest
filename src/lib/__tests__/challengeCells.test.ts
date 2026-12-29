import { describe, expect, it } from 'vitest'
import { CHALLENGES } from '@/data/challenges'
import {
  applyBackspaceToLetters,
  applyPasteToLetters,
  buildAnswerFromLetters,
  buildLetterSlots,
  countEditableSlots,
  groupSlotsIntoWords,
  isLetterByLetterCipher,
} from '../challengeCells'

describe('challengeCells helpers', () => {
  it('enables letter-by-letter cells only for one-to-one letter ciphers', () => {
    for (const ch of CHALLENGES) {
      const expected = ['caesar', 'atbash', 'rot13', 'vigenere'].includes(ch.verification.kind)
      expect(isLetterByLetterCipher(ch), ch.id).toBe(expected)
    }
  })

  it('keeps spaces and punctuation prefilled and groups contiguous letters into whole words', () => {
    const slots = buildLetterSlots("Ab-c de!")
    expect(countEditableSlots(slots)).toBe(5)
    expect(slots[2]).toMatchObject({ isEditable: false, fixedChar: '-' })
    expect(slots[4]).toMatchObject({ isEditable: false, fixedChar: ' ' })
    expect(slots[7]).toMatchObject({ isEditable: false, fixedChar: '!' })

    const words = groupSlotsIntoWords(slots)
    expect(words.map((w) => w.type)).toEqual(['word', 'space', 'word'])
    expect(words[0].slots).toHaveLength(4) // "Ab-c" stays together
    expect(words[2].slots).toHaveLength(3) // "de!" stays together

    expect(buildAnswerFromLetters(slots, ['H', 'I', 'J', 'K', 'L'])).toBe('HI-J KL!')
  })

  it('handles Backspace cleanly on filled and empty cells', () => {
    const r1 = applyBackspaceToLetters(['H', 'E', '', '', ''], 1)
    expect(r1).toEqual({ letters: ['H', '', '', '', ''], nextPos: 1 })

    const r2 = applyBackspaceToLetters(['H', '', '', '', ''], 1)
    expect(r2).toEqual({ letters: ['', '', '', '', ''], nextPos: 0 })

    const r3 = applyBackspaceToLetters(['', '', ''], 0)
    expect(r3).toEqual({ letters: ['', '', ''], nextPos: 0 })
  })

  it('handles pasting short words, partial fragments, and long multi-word phrases', () => {
    const shortRes = applyPasteToLetters(5, ['', '', '', '', ''], 0, 'Hello')
    expect(shortRes.letters.join('')).toBe('HELLO')
    expect(shortRes.nextPos).toBe(4)

    const fragRes = applyPasteToLetters(5, ['H', '', '', '', ''], 1, 'EL')
    expect(fragRes.letters.join('')).toBe('HEL')
    expect(fragRes.nextPos).toBe(3)

    const expert2 = CHALLENGES.find((c) => c.id === 'expert-2')!
    const slots = buildLetterSlots(expert2.encryptedMessage)
    const editable = countEditableSlots(slots)
    const longPaste = applyPasteToLetters(editable, Array(editable).fill(''), 3, expert2.solution)
    expect(buildAnswerFromLetters(slots, longPaste.letters).toUpperCase()).toBe(
      expert2.solution.toUpperCase(),
    )
  })
})
