import { useMemo, useRef, useState } from 'react'
import {
  applyBackspaceToLetters,
  applyPasteToLetters,
  buildAnswerFromLetters,
  buildLetterSlots,
  countEditableSlots,
  groupSlotsIntoWords,
} from '@/lib/challengeCells'
import { cn } from '@/lib/utils'

interface LetterAnswerInputProps {
  id: string
  ciphertext: string
  label: string
  letters: string[]
  onLettersChange: (nextLetters: string[]) => void
  onSubmit: () => void
  variant?: 'tape' | 'dark'
  invalid?: boolean
  success?: boolean
  shakeKey?: number
  disabled?: boolean
  onCellFocus?: (el: HTMLElement | null) => void
  className?: string
}

export function LetterAnswerInput({
  id,
  ciphertext,
  label,
  letters,
  onLettersChange,
  onSubmit,
  variant = 'tape',
  invalid = false,
  success = false,
  shakeKey = 0,
  disabled = false,
  onCellFocus,
  className,
}: LetterAnswerInputProps) {
  const inputRef = useRef<HTMLInputElement | null>(null)
  const slots = useMemo(() => buildLetterSlots(ciphertext), [ciphertext])
  const editableCount = useMemo(() => countEditableSlots(slots), [slots])
  const words = useMemo(() => groupSlotsIntoWords(slots), [slots])
  const maxWordLen = useMemo(
    () => words.reduce((m, w) => (w.type === 'word' ? Math.max(m, w.slots.length) : m), 0),
    [words],
  )
  const fullAnswer = useMemo(() => buildAnswerFromLetters(slots, letters), [slots, letters])

  const [activePos, setActivePos] = useState(0)
  const [focused, setFocused] = useState(false)

  const clampedPos = editableCount > 0 ? Math.min(Math.max(0, activePos), editableCount - 1) : 0
  const isTape = variant === 'tape'

  const focusCell = (editableIdx: number, el?: HTMLElement | null) => {
    if (disabled) return
    const next = Math.min(Math.max(0, editableIdx), Math.max(0, editableCount - 1))
    setActivePos(next)
    inputRef.current?.focus({ preventScroll: true })
    if (onCellFocus) {
      onCellFocus(el ?? null)
    } else {
      el?.scrollIntoView({ block: 'nearest' })
    }
  }

  const setLetterAt = (pos: number, char: string) => {
    const next = letters.slice(0, editableCount)
    while (next.length < editableCount) next.push('')
    next[pos] = char.toUpperCase()
    onLettersChange(next)
    if (pos < editableCount - 1) {
      setActivePos(pos + 1)
    }
  }

  const handleKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    if (disabled) return
    if (event.ctrlKey || event.metaKey || event.altKey) return

    if (event.key === 'Enter') {
      event.preventDefault()
      onSubmit()
      return
    }
    if (event.key === 'Backspace') {
      event.preventDefault()
      const res = applyBackspaceToLetters(letters, clampedPos)
      onLettersChange(res.letters)
      setActivePos(res.nextPos)
      return
    }
    if (event.key === 'Delete') {
      event.preventDefault()
      const next = letters.slice(0, editableCount)
      while (next.length < editableCount) next.push('')
      next[clampedPos] = ''
      onLettersChange(next)
      return
    }
    if (event.key === 'ArrowLeft') {
      event.preventDefault()
      setActivePos((p) => Math.max(0, p - 1))
      return
    }
    if (event.key === 'ArrowRight') {
      event.preventDefault()
      setActivePos((p) => Math.min(editableCount - 1, p + 1))
      return
    }
    if (event.key === 'Home') {
      event.preventDefault()
      setActivePos(0)
      return
    }
    if (event.key === 'End') {
      event.preventDefault()
      setActivePos(Math.max(0, editableCount - 1))
      return
    }
    if (event.key === ' ') {
      event.preventDefault()
      if (clampedPos < editableCount - 1) setActivePos(clampedPos + 1)
      return
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      event.preventDefault()
      setLetterAt(clampedPos, event.key)
    }
  }

  // Fallback for mobile soft keyboards / IME composition / Playwright fill()
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    if (disabled) return
    const raw = event.target.value
    const alphaOnly = raw.replace(/[^a-zA-Z]/g, '').toUpperCase()
    const currentAlpha = letters.join('')

    if (alphaOnly === currentAlpha) return

    if (alphaOnly.length === currentAlpha.length + 1) {
      const addedChar = alphaOnly[alphaOnly.length - 1]
      setLetterAt(clampedPos, addedChar)
      return
    }

    if (alphaOnly.length === currentAlpha.length - 1 && alphaOnly.length < currentAlpha.length) {
      const res = applyBackspaceToLetters(letters, clampedPos)
      onLettersChange(res.letters)
      setActivePos(res.nextPos)
      return
    }

    const pasted = applyPasteToLetters(editableCount, Array(editableCount).fill(''), 0, raw)
    onLettersChange(pasted.letters)
    setActivePos(pasted.nextPos)
  }

  const handlePaste = (event: React.ClipboardEvent<HTMLInputElement>) => {
    if (disabled) return
    const pastedText = event.clipboardData.getData('text')
    if (!pastedText) return
    event.preventDefault()
    const res = applyPasteToLetters(editableCount, letters, clampedPos, pastedText)
    onLettersChange(res.letters)
    setActivePos(res.nextPos)
  }

  // Slightly narrower cells when the longest word is >= 8 letters so even 10-letter words fit at 360px.
  const cellWidthClass = maxWordLen >= 8 ? 'w-[28px] sm:w-9' : 'w-9 sm:w-10'
  const wordGapClass = maxWordLen >= 8 ? 'gap-[2px] sm:gap-1' : 'gap-1'
  const cipherFontClass =
    maxWordLen >= 8
      ? 'text-[18px] sm:text-[22px]'
      : isTape
        ? 'text-[20px] sm:text-[26px]'
        : 'text-[14px]'

  const grid = (
    <div
      key={shakeKey}
      aria-hidden="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) focusCell(clampedPos)
      }}
      className={cn(
        'flex flex-wrap items-start gap-x-4 gap-y-2.5 sm:gap-y-3',
        !isTape && 'rounded-[6px] py-1',
        shakeKey > 0 && 'animate-cq-shake',
      )}
    >
      {words.map((token, tokenIdx) => {
        if (token.type === 'space') return null
        return (
          <div key={tokenIdx} className={cn('inline-flex max-w-full flex-wrap items-end', wordGapClass)}>
            {token.slots.map((slot) => {
              if (!slot.isEditable) {
                return (
                  <div
                    key={slot.index}
                    className="flex flex-col items-center gap-1"
                  >
                    <span
                      className={cn(
                        'font-mono font-medium leading-none',
                        cipherFontClass,
                        isTape ? 'text-[#141A26]' : 'text-muted-foreground',
                      )}
                    >
                      {slot.cipherChar}
                    </span>
                    <span
                      className={cn(
                        'flex h-11 w-4 items-center justify-center font-mono text-[16px] font-medium',
                        isTape ? 'text-[#141A26]' : 'text-muted-foreground',
                      )}
                    >
                      {slot.fixedChar}
                    </span>
                  </div>
                )
              }

              const val = letters[slot.editableIndex] ?? ''
              const isActive = focused && slot.editableIndex === clampedPos

              return (
                <div
                  key={slot.index}
                  data-cell-index={slot.editableIndex}
                  data-active-cell={isActive ? 'true' : undefined}
                  onClick={(e) => focusCell(slot.editableIndex, e.currentTarget)}
                  className="flex cursor-text flex-col items-center gap-1"
                >
                  <span
                    className={cn(
                      'font-mono font-medium leading-none',
                      cipherFontClass,
                      isTape ? 'text-[#141A26]' : 'text-muted-foreground',
                    )}
                  >
                    {slot.cipherChar}
                  </span>
                  <div
                    className={cn(
                      'flex h-11 items-center justify-center rounded-[6px] border font-mono text-[18px] font-semibold uppercase transition-colors',
                      cellWidthClass,
                      disabled && 'opacity-60',
                      isTape
                        ? invalid
                          ? 'border-2 border-[#A61C28] bg-[#F5F3EB] text-[#141A26]'
                          : success
                            ? 'border-2 border-[#0F5C3F] bg-[#F5F3EB] text-[#0F5C3F]'
                            : isActive
                              ? 'border-2 border-[#141A26] bg-white text-[#141A26] ring-2 ring-[#141A26] ring-offset-2 ring-offset-[#E9E4D4]'
                              : val
                                ? 'border-[#4A5264] bg-[#F5F3EB] text-[#141A26]'
                                : 'border-[#4A5264] bg-[#F5F3EB] text-[#141A26] hover:border-[#141A26]'
                        : invalid
                          ? 'border-error bg-error/10 text-foreground'
                          : success
                            ? 'border-solved bg-solved/10 text-solved'
                            : isActive
                              ? 'border-ring bg-raised text-foreground ring-2 ring-ring ring-offset-2 ring-offset-canvas'
                              : val
                                ? 'border-input bg-surface text-foreground'
                                : 'border-input bg-canvas text-foreground hover:border-foreground/60',
                    )}
                  >
                    {val}
                  </div>
                </div>
              )
            })}
          </div>
        )
      })}
    </div>
  )

  const srInput = (
    <input
      ref={inputRef}
      id={id}
      type="text"
      value={fullAnswer}
      onChange={handleChange}
      onKeyDown={handleKeyDown}
      onPaste={handlePaste}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      aria-label={label}
      aria-invalid={invalid}
      autoComplete="off"
      autoCorrect="off"
      autoCapitalize="characters"
      spellCheck={false}
      inputMode="text"
      enterKeyHint="done"
      disabled={disabled}
      className="sr-only"
    />
  )

  if (isTape) {
    return (
      <figure
        className={cn('cipher-tape w-full overflow-hidden', className)}
        aria-label="Challenge ciphertext with letter answer boxes"
      >
        {srInput}
        <div className="px-2.5 py-3 sm:px-6 sm:py-4">
          {grid}
        </div>
      </figure>
    )
  }

  return (
    <div className={cn('relative flex flex-col gap-2', className)}>
      {srInput}
      {grid}
    </div>
  )
}
