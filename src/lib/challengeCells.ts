import type { Challenge } from '@/data/challenges'

export function isLetterByLetterCipher(challenge: Challenge): boolean {
  const { kind } = challenge.verification
  return kind === 'caesar' || kind === 'atbash' || kind === 'rot13' || kind === 'vigenere'
}

export interface LetterSlot {
  index: number
  editableIndex: number
  cipherChar: string
  isEditable: boolean
  fixedChar: string
}

export interface WordToken {
  type: 'word' | 'space'
  slots: LetterSlot[]
}

export function buildLetterSlots(ciphertext: string): LetterSlot[] {
  const slots: LetterSlot[] = []
  let editableCursor = 0
  for (let i = 0; i < ciphertext.length; i++) {
    const ch = ciphertext[i]
    const isLetter = /[a-zA-Z]/.test(ch)
    if (isLetter) {
      slots.push({
        index: i,
        editableIndex: editableCursor++,
        cipherChar: ch,
        isEditable: true,
        fixedChar: '',
      })
    } else {
      slots.push({
        index: i,
        editableIndex: -1,
        cipherChar: ch,
        isEditable: false,
        fixedChar: ch,
      })
    }
  }
  return slots
}

export function countEditableSlots(slots: LetterSlot[]): number {
  return slots.reduce((acc, s) => (s.isEditable ? acc + 1 : acc), 0)
}

export function groupSlotsIntoWords(slots: LetterSlot[]): WordToken[] {
  const tokens: WordToken[] = []
  let currentWord: LetterSlot[] = []

  for (const slot of slots) {
    if (slot.cipherChar === ' ') {
      if (currentWord.length > 0) {
        tokens.push({ type: 'word', slots: currentWord })
        currentWord = []
      }
      tokens.push({ type: 'space', slots: [slot] })
    } else {
      currentWord.push(slot)
    }
  }

  if (currentWord.length > 0) {
    tokens.push({ type: 'word', slots: currentWord })
  }

  return tokens
}

export function buildAnswerFromLetters(slots: LetterSlot[], letters: string[]): string {
  return slots
    .map((slot) => (slot.isEditable ? letters[slot.editableIndex] ?? '' : slot.fixedChar))
    .join('')
}

export function applyPasteToLetters(
  editableCount: number,
  currentLetters: string[],
  startEditableIndex: number,
  pastedText: string,
): { letters: string[]; nextPos: number } {
  const next = currentLetters.slice(0, editableCount)
  while (next.length < editableCount) next.push('')
  if (editableCount === 0) return { letters: next, nextPos: 0 }

  const alphaOnly = pastedText.replace(/[^a-zA-Z]/g, '').toUpperCase()
  if (!alphaOnly) {
    return {
      letters: next,
      nextPos: Math.min(Math.max(0, startEditableIndex), editableCount - 1),
    }
  }

  const start =
    alphaOnly.length >= editableCount || pastedText.trim().includes(' ')
      ? 0
      : Math.min(Math.max(0, startEditableIndex), editableCount - 1)

  let cursor = start
  for (let i = 0; i < alphaOnly.length && cursor < editableCount; i++) {
    next[cursor] = alphaOnly[i]
    cursor++
  }

  const nextPos = Math.min(cursor, editableCount - 1)
  return { letters: next, nextPos }
}

export function applyBackspaceToLetters(
  currentLetters: string[],
  activePos: number,
): { letters: string[]; nextPos: number } {
  const next = [...currentLetters]
  if (next.length === 0) return { letters: next, nextPos: 0 }

  const pos = Math.min(Math.max(0, activePos), next.length - 1)
  if (next[pos]) {
    next[pos] = ''
    return { letters: next, nextPos: pos }
  }
  if (pos > 0) {
    next[pos - 1] = ''
    return { letters: next, nextPos: pos - 1 }
  }
  return { letters: next, nextPos: 0 }
}
