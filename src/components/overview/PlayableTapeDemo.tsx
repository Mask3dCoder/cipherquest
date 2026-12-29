import { useState } from 'react'
import { CheckIcon, RotateCcwIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { LetterAnswerInput } from '@/components/challenges/LetterAnswerInput'
import { CipherTape } from '@/components/shared/CipherTape'

import { useApp } from '@/context/AppContext'
import { prefersReducedMotion } from '@/lib/motion'

const DEMO_CIPHER = 'FRGH'
const DEMO_PLAIN = 'CODE'

export function PlayableTapeDemo() {
  const { state } = useApp()
  const [letters, setLetters] = useState<string[]>(['', '', '', ''])
  const [solved, setSolved] = useState(false)
  const [revealState, setRevealState] = useState<'flipping' | 'revealed'>('revealed')
  const [wrong, setWrong] = useState(false)
  const [shakeKey, setShakeKey] = useState(0)

  const checkAnswer = (nextLetters: string[]) => {
    const attempt = nextLetters.join('').toUpperCase()
    if (attempt.length < DEMO_PLAIN.length) return
    if (attempt === DEMO_PLAIN) {
      const reduced = prefersReducedMotion(state.settings.reducedMotion)
      setRevealState(reduced ? 'revealed' : 'flipping')
      setSolved(true)
      setWrong(false)
    } else {
      setWrong(true)
      if (!prefersReducedMotion(state.settings.reducedMotion)) {
        setShakeKey((k) => k + 1)
      }
    }
  }

  const handleLettersChange = (next: string[]) => {
    setLetters(next)
    if (wrong) setWrong(false)
    if (next.every((ch) => Boolean(ch))) {
      checkAnswer(next)
    }
  }

  const reset = () => {
    setLetters(['', '', '', ''])
    setSolved(false)
    setWrong(false)
    setShakeKey(0)
  }

  return (
    <div className="flex max-w-[460px] flex-col gap-3">
      {solved ? (
        <div className="flex flex-col gap-2">
          <CipherTape
            ciphertext={DEMO_CIPHER}
            plaintext={DEMO_PLAIN}
            revealState={revealState}
            solved
            label="Solved example plaintext"
          />
          <div className="flex flex-wrap items-center justify-between gap-2 text-[14px]">
            <span className="inline-flex items-center gap-1.5 font-medium text-solved">
              <CheckIcon className="size-4" aria-hidden="true" />
              Nice — each letter shifted back 3.
            </span>
            <Button type="button" variant="ghost" size="sm" onClick={reset}>
              <RotateCcwIcon data-icon="inline-start" />
              Try again
            </Button>
          </div>
        </div>
      ) : (
        <div className="flex flex-col gap-2">
          <LetterAnswerInput
            id="overview-demo-input"
            variant="tape"
            ciphertext={DEMO_CIPHER}
            label="Try a 4-letter Caesar example shifted forward by 3"
            letters={letters}
            onLettersChange={handleLettersChange}
            onSubmit={() => checkAnswer(letters)}
            invalid={wrong}
            shakeKey={wrong ? shakeKey : 0}
          />
          <p className="text-[14px] text-muted-foreground" role="status" aria-live="polite">
            {wrong
              ? 'Not quite — shift each letter back 3 in the alphabet (F → C).'
              : 'Try it: shift each letter back 3 (F → C, R → O…).'}
          </p>
        </div>
      )}
    </div>
  )
}
