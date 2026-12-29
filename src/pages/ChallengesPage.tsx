import { useEffect, useMemo, useRef, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  LightbulbIcon,
  RotateCcwIcon,
  UnlockIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { CaesarShiftStrip } from '@/components/challenges/CaesarShiftStrip'
import { LetterAnswerInput } from '@/components/challenges/LetterAnswerInput'
import { CipherTape } from '@/components/shared/CipherTape'
import { CopyButton } from '@/components/shared/CopyButton'
import { ScrollableTabStrip } from '@/components/shared/ScrollableTabStrip'
import { useApp } from '@/context/AppContext'
import {
  DIFFICULTIES,
  DIFFICULTY_META,
  getChallengesByDifficulty,
  type Difficulty,
} from '@/data/challenges'
import {
  buildAnswerFromLetters,
  buildLetterSlots,
  countEditableSlots,
  isLetterByLetterCipher,
} from '@/lib/challengeCells'
import { buildWrongAnswerFeedback } from '@/lib/challengeFeedback'
import { focusChallengeLevelTarget, isCoarsePointerDevice } from '@/lib/challengeFocus'
import { getChallengeHintSteps, getSolvedExplanation } from '@/lib/challengeHints'
import { getUtf8ByteLength } from '@/lib/crypto'
import { prefersReducedMotion } from '@/lib/motion'
import { cn } from '@/lib/utils'

interface FeedbackState {
  type: 'success' | 'error'
  title: string
  detail: string
  pointsAwarded?: number
}

export function ChallengesPage() {
  const navigate = useNavigate()
  const {
    state,
    activeDifficulty,
    setActiveDifficulty,
    revealHintStep,
    recordChallengeAttempt,
    setCurrentLevel,
    resetDifficultyProgress,
    setLabHandoff,
  } = useApp()

  const tierChallenges = useMemo(
    () => getChallengesByDifficulty(activeDifficulty),
    [activeDifficulty],
  )
  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds])
  const savedIdx = state.currentLevelByDifficulty[activeDifficulty] ?? 0
  const levelIdx = Math.min(Math.max(0, savedIdx), tierChallenges.length - 1)
  const challenge = tierChallenges[levelIdx]
  const meta = DIFFICULTY_META[activeDifficulty]

  const tierSolvedCount = tierChallenges.filter((c) => completedSet.has(c.id)).length
  const isCurrentSolved = completedSet.has(challenge.id)
  const isTierComplete = tierSolvedCount === tierChallenges.length
  const isLastInTier = levelIdx >= tierChallenges.length - 1
  const nextTierIdx = DIFFICULTIES.indexOf(activeDifficulty) + 1
  const nextTier: Difficulty | null =
    nextTierIdx < DIFFICULTIES.length ? DIFFICULTIES[nextTierIdx] : null

  const hintStage = state.hintStageById[challenge.id] ?? 0
  const hintCharged = state.hintUsedIds.includes(challenge.id)
  const hintSteps = useMemo(() => getChallengeHintSteps(challenge), [challenge])
  const solvedExplanation = useMemo(() => getSolvedExplanation(challenge), [challenge])

  const useLetterCells = useMemo(() => isLetterByLetterCipher(challenge), [challenge])
  const letterSlots = useMemo(
    () => (useLetterCells ? buildLetterSlots(challenge.encryptedMessage) : []),
    [useLetterCells, challenge.encryptedMessage],
  )
  const editableCount = useMemo(() => countEditableSlots(letterSlots), [letterSlots])

  const [textAnswer, setTextAnswer] = useState('')
  const [letters, setLetters] = useState<string[]>(() => Array(editableCount).fill(''))
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)
  const [revealState, setRevealState] = useState<'cipher' | 'flipping' | 'revealed'>('cipher')
  const [shakeKey, setShakeKey] = useState(0)
  const [nextEnabledAt, setNextEnabledAt] = useState(0)
  const [hintAnnouncement, setHintAnnouncement] = useState('')
  const [pendingFocusChallengeId, setPendingFocusChallengeId] = useState<string | null>(null)

  const nextActionRef = useRef<HTMLButtonElement | null>(null)
  const submitRef = useRef<HTMLButtonElement | null>(null)
  const flipTimerRef = useRef<number | null>(null)
  const focusTimerRef = useRef<number | null>(null)

  useEffect(() => {
    setTextAnswer('')
    setLetters(Array(editableCount).fill(''))
    setFeedback(null)
    setShakeKey(0)
    setRevealState(completedSet.has(challenge.id) ? 'revealed' : 'cipher')
    setNextEnabledAt(0)
    setHintAnnouncement('')

    if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current)
    if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [challenge.id, editableCount])

  useEffect(() => {
    return () => {
      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current)
      if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
    }
  }, [])

  useEffect(() => {
    if (pendingFocusChallengeId !== challenge.id) return
    if (feedback !== null) return
    const solvedNow = completedSet.has(challenge.id)
    if (useLetterCells && !solvedNow && revealState !== 'cipher') return
    if (useLetterCells && solvedNow && revealState !== 'revealed') return

    setPendingFocusChallengeId(null)
    const answerEl = document.getElementById('challenge-answer') as HTMLInputElement | null
    const headingEl = document.getElementById('challenge-level-heading')
    focusChallengeLevelTarget({
      isCoarsePointer: isCoarsePointerDevice(),
      answerEl,
      headingEl,
    })
  }, [pendingFocusChallengeId, challenge.id, feedback, useLetterCells, revealState, completedSet])

  // Guard Enter presses briefly right after solving so submitting cannot skip the result screen.
  useEffect(() => {
    if (feedback?.type !== 'success') return
    const onGlobalKey = (event: KeyboardEvent) => {
      if (event.key !== 'Enter') return
      if (Date.now() < nextEnabledAt) {
        event.preventDefault()
        event.stopPropagation()
      }
    }
    window.addEventListener('keydown', onGlobalKey, true)
    return () => window.removeEventListener('keydown', onGlobalKey, true)
  }, [feedback?.type, nextEnabledAt])

  const submitValue = () => {
    const rawUser = useLetterCells
      ? buildAnswerFromLetters(letterSlots, letters)
      : textAnswer
    const cleanedUser = rawUser.trim()
    const hasMissingLetters =
      useLetterCells && letters.slice(0, editableCount).some((ch) => !ch)

    if (!cleanedUser || (useLetterCells && hasMissingLetters)) {
      setFeedback({
        type: 'error',
        title: 'Not quite',
        detail: useLetterCells
          ? 'Fill in every letter box before submitting.'
          : 'Enter your decoded answer before submitting.',
      })
      setShakeKey((k) => (prefersReducedMotion(state.settings.reducedMotion) ? k : k + 1))
      document.getElementById('challenge-answer')?.focus()
      return
    }

    const expected = challenge.solution.trim()
    const matched = cleanedUser.toUpperCase() === expected.toUpperCase()

    if (matched) {
      const reduced = prefersReducedMotion(state.settings.reducedMotion)
      const { pointsAwarded, alreadySolved } = recordChallengeAttempt(challenge.id, true)
      setRevealState(reduced ? 'revealed' : 'flipping')
      setFeedback({
        type: 'success',
        title: alreadySolved ? 'Correct' : `Solved · +${pointsAwarded} pts`,
        detail: solvedExplanation,
        pointsAwarded,
      })
      setNextEnabledAt(Date.now() + 500)

      if (flipTimerRef.current) window.clearTimeout(flipTimerRef.current)
      if (!reduced) {
        flipTimerRef.current = window.setTimeout(() => {
          setRevealState('revealed')
        }, 860)
      }

      if (focusTimerRef.current) window.clearTimeout(focusTimerRef.current)
      if (reduced) {
        window.requestAnimationFrame(() => nextActionRef.current?.focus())
      } else {
        focusTimerRef.current = window.setTimeout(() => {
          nextActionRef.current?.focus()
        }, 450)
      }
    } else {
      recordChallengeAttempt(challenge.id, false)
      setFeedback({
        type: 'error',
        title: 'Not quite',
        detail: buildWrongAnswerFeedback(challenge, cleanedUser),
      })
      if (!prefersReducedMotion(state.settings.reducedMotion)) {
        setShakeKey((k) => k + 1)
      }
      document.getElementById('challenge-answer')?.focus()
    }
  }

  const handleFormSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    if (feedback?.type === 'success') return
    submitValue()
  }

  const goToLevel = (index: number) => {
    const clamped = Math.min(Math.max(0, index), tierChallenges.length - 1)
    if (clamped !== levelIdx) {
      setPendingFocusChallengeId(tierChallenges[clamped].id)
    }
    setCurrentLevel(activeDifficulty, clamped)
  }

  const goToNextTier = () => {
    if (!nextTier) return
    const firstNext = getChallengesByDifficulty(nextTier)[0]
    if (firstNext) {
      setPendingFocusChallengeId(firstNext.id)
    }
    setActiveDifficulty(nextTier)
    setCurrentLevel(nextTier, 0)
  }

  const sendToDecryptLab = () => {
    setLabHandoff({
      algorithm: challenge.labAlgorithm ?? 'caesar',
      text: challenge.encryptedMessage,
      challengeId: challenge.id,
      challengeDifficulty: challenge.difficulty,
      challengeLevel: challenge.level,
      challengeTitle: challenge.title,
    })
    navigate('/decrypt')
  }

  const justSolved = feedback?.type === 'success'
  const showSolvedBanner = justSolved
  const showMergedTape = useLetterCells && revealState === 'cipher'

  return (
    <div className="flex flex-col gap-2.5 animate-cq-enter sm:gap-4">
      {/* Compact Header & Progress */}
      <div className="flex flex-col gap-1.5 sm:gap-2">
        <div className="flex items-baseline justify-between gap-4">
          <h1
            tabIndex={-1}
            className="w-fit text-[20px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground outline-none focus:outline-none focus-visible:outline-none sm:text-[24px]"
          >
            Challenges
          </h1>
          <span className="text-[14px] text-muted-foreground tabular-nums">
            {tierSolvedCount} of {tierChallenges.length} solved
          </span>
        </div>
        <div className="h-[3px] w-full overflow-hidden rounded-full bg-raised">
          <div
            className={cn('h-full transition-all duration-300', meta.barClass)}
            style={{ width: `${Math.round((tierSolvedCount / tierChallenges.length) * 100)}%` }}
          />
        </div>
      </div>

      {/* Underline Difficulty Tabs */}
      <ScrollableTabStrip className="border-b border-border">
        <div
          role="tablist"
          aria-label="Challenge difficulty tiers"
          className="flex items-center gap-5"
        >
          {DIFFICULTIES.map((diff, idx) => {
            const dMeta = DIFFICULTY_META[diff]
            const list = getChallengesByDifficulty(diff)
            const solved = list.filter((c) => completedSet.has(c.id)).length
            const isActive = diff === activeDifficulty
            return (
              <button
                key={diff}
                type="button"
                role="tab"
                aria-selected={isActive}
                tabIndex={isActive ? 0 : -1}
                onClick={() => setActiveDifficulty(diff)}
                onKeyDown={(e) => {
                  if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                    e.preventDefault()
                    const nextIdx =
                      e.key === 'ArrowRight'
                        ? (idx + 1) % DIFFICULTIES.length
                        : (idx - 1 + DIFFICULTIES.length) % DIFFICULTIES.length
                    setActiveDifficulty(DIFFICULTIES[nextIdx])
                    const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
                    tabs?.[nextIdx]?.focus()
                  }
                }}
                className={cn(
                  'relative flex min-h-11 shrink-0 items-center gap-2 rounded-t-[6px] pb-1.5 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-9 sm:pb-2',
                  isActive
                    ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                <span className={cn('size-2 rounded-full', dMeta.barClass, !isActive && 'opacity-65')} aria-hidden="true" />
                <span>{dMeta.label}</span>
                <span className="text-[14px] text-muted-foreground tabular-nums">
                  {solved}/{list.length}
                </span>
              </button>
            )
          })}
        </div>
      </ScrollableTabStrip>

      {/* Mobile horizontal level strip */}
      <ScrollableTabStrip className="lg:hidden" innerClassName="pb-0.5">
        <div className="flex gap-1.5">
          {tierChallenges.map((item, idx) => {
            const solved = completedSet.has(item.id)
            const active = idx === levelIdx
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => goToLevel(idx)}
                aria-current={active ? 'true' : undefined}
                className={cn(
                  'flex h-11 min-w-11 shrink-0 items-center justify-center gap-1 rounded-[6px] border px-2 text-[14px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:h-9 sm:min-w-9 sm:px-2.5',
                  active
                    ? 'border-foreground bg-raised font-medium text-foreground'
                    : solved
                      ? 'border-solved/60 bg-solved/10 text-solved'
                      : 'border-input bg-surface text-muted-foreground hover:bg-raised hover:text-foreground',
                )}
              >
                {solved && <CheckIcon className="size-3.5 text-solved" aria-hidden="true" />}
                <span>{item.level}</span>
              </button>
            )
          })}
        </div>
      </ScrollableTabStrip>

      {/* Compact left rail + Centred puzzle desk */}
      <div className="grid gap-6 lg:grid-cols-[220px_1fr] lg:gap-10">
        <aside className="hidden border-r border-border pr-4 lg:block" aria-label="Level list">
          <nav className="flex max-h-[560px] flex-col gap-1 overflow-y-auto pr-1">
            {tierChallenges.map((item, idx) => {
              const solved = completedSet.has(item.id)
              const active = idx === levelIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToLevel(idx)}
                  aria-current={active ? 'true' : undefined}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-[6px] px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-raised text-foreground'
                      : 'text-muted-foreground hover:bg-raised/60 hover:text-foreground',
                  )}
                >
                  <span className="w-5 shrink-0 text-[14px] tabular-nums">
                    {item.level}
                  </span>
                  <span className={cn('min-w-0 flex-1 truncate text-[14px]', active && 'font-medium')}>
                    {item.title}
                  </span>
                  {solved && <CheckIcon className="size-4 shrink-0 text-solved" aria-label="Solved" />}
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Centred Puzzle Column */}
        <section className="mx-auto flex w-full max-w-[720px] min-w-0 flex-col gap-3 sm:gap-4">
          {/* 1. Level and points, 2. Title, 3. One-line briefing */}
          <div className="flex flex-col gap-0.5 sm:gap-1">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[14px] text-muted-foreground">
              <span className="tabular-nums">
                Level {challenge.level} of {tierChallenges.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-foreground">{challenge.cipherType}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{meta.pointsPerChallenge} pts</span>
              {isCurrentSolved && !justSolved && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-solved">
                    <CheckIcon className="size-4" aria-hidden="true" />
                    Solved
                  </span>
                </>
              )}
            </div>
            <h2
              id="challenge-level-heading"
              tabIndex={-1}
              className="text-[20px] font-semibold leading-[1.2] text-foreground outline-none focus:outline-none focus-visible:outline-none sm:text-[24px]"
            >
              {challenge.title}
            </h2>
            <p className="max-w-[66ch] text-[14px] leading-[1.4] text-muted-foreground sm:text-[16px] sm:leading-[1.5]">
              {challenge.briefing}
            </p>
          </div>

          {/* 4 & 5. Tape + Answer */}
          <form onSubmit={handleFormSubmit} className="flex flex-col gap-2.5 sm:gap-3">
            {/* Single-input puzzles show separate CipherTape above the input */}
            {!useLetterCells && (
              <div className="flex flex-col gap-2">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[14px] text-muted-foreground">
                    {state.settings.showMetadata
                      ? `${challenge.encryptedMessage.length} chars · ${getUtf8ByteLength(challenge.encryptedMessage)} B`
                      : 'Challenge message'}
                  </span>
                  <div className="flex items-center gap-2">
                    <CopyButton
                      value={challenge.encryptedMessage}
                      label="Copy"
                      toastMessage="Ciphertext copied"
                      variant="ghost"
                      size="sm"
                    />
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={sendToDecryptLab}
                    >
                      <UnlockIcon data-icon="inline-start" />
                      Open in Lab
                    </Button>
                  </div>
                </div>
                <CipherTape
                  ciphertext={challenge.encryptedMessage}
                  plaintext={challenge.solution}
                  revealState={revealState}
                  solved={isCurrentSolved}
                  shakeKey={feedback?.type === 'error' ? shakeKey : 0}
                />
              </div>
            )}

            {/* Letter-by-letter puzzles merge ciphertext + cells directly on the paper tape */}
            {useLetterCells && (
              <div className="flex flex-col gap-2">
                {showMergedTape ? (
                  <LetterAnswerInput
                    key={challenge.id}
                    id="challenge-answer"
                    variant="tape"
                    ciphertext={challenge.encryptedMessage}
                    label={`Decoded answer for ${challenge.title}, ${editableCount} letters`}
                    letters={letters}
                    onLettersChange={(next) => {
                      setLetters(next)
                      if (feedback?.type === 'error') setFeedback(null)
                    }}
                    onSubmit={submitValue}
                    invalid={feedback?.type === 'error'}
                    success={feedback?.type === 'success'}
                    shakeKey={feedback?.type === 'error' ? shakeKey : 0}
                    disabled={justSolved}
                    onCellFocus={(el) => {
                      el?.scrollIntoView({ block: 'nearest' })
                      submitRef.current?.scrollIntoView({ block: 'nearest' })
                    }}
                  />
                ) : (
                  <div className="flex flex-col gap-2">
                    <CipherTape
                      ciphertext={challenge.encryptedMessage}
                      plaintext={challenge.solution}
                      revealState={revealState}
                      solved={isCurrentSolved}
                    />
                    {isCurrentSolved && !justSolved && (
                      <div className="flex flex-wrap items-center gap-2">
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={() => {
                            setLetters(Array(editableCount).fill(''))
                            setRevealState('cipher')
                          }}
                        >
                          Replay puzzle
                        </Button>
                        <CopyButton
                          value={challenge.encryptedMessage}
                          label="Copy"
                          toastMessage="Ciphertext copied"
                          variant="ghost"
                          size="sm"
                        />
                        <Button
                          type="button"
                          variant="outline"
                          size="sm"
                          onClick={sendToDecryptLab}
                        >
                          <UnlockIcon data-icon="inline-start" />
                          Open in Lab
                        </Button>
                      </div>
                    )}
                  </div>
                )}
              </div>
            )}

            {/* Single text field for non-1-to-1 ciphers */}
            {!useLetterCells && (
              <div className="flex flex-col gap-1.5">
                <Label htmlFor="challenge-answer" className="text-[14px] font-medium text-foreground">
                  Your answer
                </Label>
                <Input
                  id="challenge-answer"
                  value={textAnswer}
                  onChange={(e) => {
                    setTextAnswer(e.target.value)
                    if (feedback?.type === 'error') setFeedback(null)
                  }}
                  placeholder="Type your decoded answer and press Enter..."
                  aria-invalid={feedback?.type === 'error'}
                  data-state={feedback?.type === 'success' ? 'success' : undefined}
                  disabled={justSolved}
                  className={cn(
                    'font-mono',
                    feedback?.type === 'error' && shakeKey > 0 && 'animate-cq-shake',
                  )}
                  autoComplete="off"
                  spellCheck={false}
                />
              </div>
            )}

            {/* 6. Submit + compact secondary actions (hide Submit while showing solved tape replay state) */}
            {!showSolvedBanner && (!useLetterCells || showMergedTape) && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-2.5">
                  <Button ref={submitRef} type="submit" size="default">
                    Submit
                  </Button>
                  {useLetterCells && (
                    <>
                      <CopyButton
                        value={challenge.encryptedMessage}
                        label="Copy"
                        toastMessage="Ciphertext copied"
                        variant="ghost"
                        size="sm"
                      />
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={sendToDecryptLab}
                      >
                        <UnlockIcon data-icon="inline-start" />
                        Open in Lab
                      </Button>
                    </>
                  )}
                </div>
                {useLetterCells && state.settings.showMetadata && (
                  <span className="hidden text-[14px] text-muted-foreground tabular-nums sm:inline">
                    {challenge.encryptedMessage.length} chars · {getUtf8ByteLength(challenge.encryptedMessage)} B
                  </span>
                )}
              </div>
            )}

            {feedback?.type === 'error' && (
              <div
                role="status"
                aria-live="polite"
                className="flex min-w-0 items-start gap-2.5 border-l-2 border-error bg-error/10 px-3 py-2 text-[14px]"
              >
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-error" aria-hidden="true" />
                <div className="flex flex-col gap-0.5">
                  <span className="font-medium text-error">{feedback.title}</span>
                  <span className="text-foreground">{feedback.detail}</span>
                </div>
              </div>
            )}

            {useLetterCells && challenge.verification.kind === 'caesar' && showMergedTape && !justSolved && (
              <CaesarShiftStrip />
            )}
          </form>

          {/* Celebratory Solved Panel (no toast) */}
          {showSolvedBanner && (
            <div
              role="status"
              aria-live="polite"
              className="flex flex-col gap-3 border-l-2 border-solved bg-solved/10 px-4 py-3.5 sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex min-w-0 items-start gap-3">
                <CheckIcon className="mt-0.5 size-5 shrink-0 text-solved" aria-hidden="true" />
                <div className="flex flex-col gap-1">
                  <span className="text-[16px] font-semibold text-solved">
                    {feedback.title}
                  </span>
                  <span className="max-w-[54ch] text-[14px] leading-[1.5] text-foreground">
                    {feedback.detail}
                  </span>
                  {isTierComplete && isLastInTier && (
                    <span className="text-[14px] text-muted-foreground">
                      {meta.label} complete ({tierChallenges.length} of {tierChallenges.length}).
                      {nextTier ? ` Ready for ${DIFFICULTY_META[nextTier].label}.` : ' You cleared every challenge.'}
                    </span>
                  )}
                </div>
              </div>
              {!isLastInTier ? (
                <Button
                  ref={nextActionRef}
                  type="button"
                  size="lg"
                  onClick={() => goToLevel(levelIdx + 1)}
                  className="shrink-0"
                >
                  Next level
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              ) : nextTier ? (
                <Button
                  ref={nextActionRef}
                  type="button"
                  size="lg"
                  onClick={goToNextTier}
                  className="shrink-0"
                >
                  Continue to {DIFFICULTY_META[nextTier].label}
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              ) : null}
            </div>
          )}

          {/* 7. Persistent Two-Step Hints */}
          <div className="flex flex-col gap-2.5 border-t border-border pt-3">
            <span role="status" aria-live="polite" className="sr-only">
              {hintAnnouncement}
            </span>
            {hintStage === 0 && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className="inline-flex items-center gap-2 text-[14px] text-muted-foreground">
                  <LightbulbIcon className="size-4 shrink-0 text-hint" aria-hidden="true" />
                  {isCurrentSolved
                    ? 'Already solved — hints will not affect your score.'
                    : hintCharged
                      ? 'Hint penalty (−20%) already applied.'
                      : 'Hints cost 20% of this level\u2019s points, charged once for both steps.'}
                </span>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => {
                    revealHintStep(challenge.id, 1)
                    setHintAnnouncement('Method hint revealed.')
                  }}
                >
                  {isCurrentSolved || hintCharged
                    ? 'Reveal method hint'
                    : 'Reveal method hint (−20%)'}
                </Button>
              </div>
            )}

            {hintStage >= 1 && (
              <div className="flex flex-col gap-2 border-l-2 border-hint pl-4 text-[14px] leading-[1.55]">
                <p className="text-foreground">
                  <span className="font-medium text-hint">Method: </span>
                  {hintSteps.method}
                </p>
                {hintStage >= 2 ? (
                  <p className="text-foreground">
                    <span className="font-medium text-hint">First letter: </span>
                    {hintSteps.workedFirstLetter}
                  </p>
                ) : (
                  <div>
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={() => {
                        revealHintStep(challenge.id, 2)
                        setHintAnnouncement('Worked first letter revealed.')
                      }}
                    >
                      Show worked first letter (included)
                    </Button>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 8. Compact Footer Navigation & Reset */}
          <div className="flex flex-col gap-3 border-t border-border pt-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={levelIdx === 0}
                  aria-describedby={levelIdx === 0 ? 'prev-disabled-note' : undefined}
                  onClick={() => goToLevel(levelIdx - 1)}
                >
                  <ArrowLeftIcon data-icon="inline-start" />
                  Previous
                </Button>
                {levelIdx === 0 && (
                  <span id="prev-disabled-note" className="text-[14px] text-muted-foreground">
                    First level in tier
                  </span>
                )}
              </div>
              <div className="flex items-center gap-3">
                {isLastInTier && (
                  <span id="next-disabled-note" className="text-[14px] text-muted-foreground">
                    Final level in tier
                  </span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={isLastInTier}
                  aria-describedby={isLastInTier ? 'next-disabled-note' : undefined}
                  onClick={() => goToLevel(levelIdx + 1)}
                >
                  Next level
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </div>
            <div className="flex justify-start">
              <AlertDialog>
                <AlertDialogTrigger asChild>
                  <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-error">
                    <RotateCcwIcon data-icon="inline-start" />
                    Reset {meta.label}
                  </Button>
                </AlertDialogTrigger>
                <AlertDialogContent className="border-border bg-popover">
                  <AlertDialogHeader>
                    <AlertDialogTitle>Reset {meta.label} progress?</AlertDialogTitle>
                    <AlertDialogDescription>
                      Clears all solved checkmarks, revealed hints, and activity entries for the {meta.label} tier in this browser.
                    </AlertDialogDescription>
                  </AlertDialogHeader>
                  <AlertDialogFooter>
                    <AlertDialogCancel>Cancel</AlertDialogCancel>
                    <AlertDialogAction
                      onClick={() => {
                        resetDifficultyProgress(activeDifficulty)
                        toast.success(`${meta.label} progress reset`)
                      }}
                      className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                    >
                      Reset tier
                    </AlertDialogAction>
                  </AlertDialogFooter>
                </AlertDialogContent>
              </AlertDialog>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}
