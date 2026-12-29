import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircleIcon,
  ArrowLeftIcon,
  ArrowRightIcon,
  CheckIcon,
  ChevronDownIcon,
  ChevronRightIcon,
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
import { CipherTape } from '@/components/shared/CipherTape'
import { CopyButton } from '@/components/shared/CopyButton'
import { useApp } from '@/context/AppContext'
import {
  DIFFICULTIES,
  DIFFICULTY_META,
  getChallengesByDifficulty,
  type Difficulty,
} from '@/data/challenges'
import { buildWrongAnswerFeedback } from '@/lib/challengeFeedback'
import { getUtf8ByteLength } from '@/lib/crypto'
import { cn } from '@/lib/utils'

interface FeedbackState {
  type: 'success' | 'error'
  title: string
  detail: string
}

export function ChallengesPage() {
  const navigate = useNavigate()
  const {
    state,
    activeDifficulty,
    setActiveDifficulty,
    markHintUsed,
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
  const hintUsed = state.hintUsedIds.includes(challenge.id)

  const [answer, setAnswer] = useState('')
  const [feedback, setFeedback] = useState<FeedbackState | null>(null)
  const [hintVisible, setHintVisible] = useState(false)

  useEffect(() => {
    setAnswer('')
    setFeedback(null)
    setHintVisible(false)
  }, [challenge.id])

  const switchDifficulty = (diff: Difficulty) => {
    setActiveDifficulty(diff)
  }

  const handleRevealHint = () => {
    if (!hintVisible) {
      markHintUsed(challenge.id)
      setHintVisible(true)
    } else {
      setHintVisible(false)
    }
  }

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault()
    const cleanedUser = answer.trim()
    if (!cleanedUser) {
      setFeedback({
        type: 'error',
        title: 'Empty submission',
        detail: 'Enter your decoded plaintext before submitting.',
      })
      return
    }

    const expected = challenge.solution.trim()
    const matched = cleanedUser.toUpperCase() === expected.toUpperCase()

    if (matched) {
      const { pointsAwarded, alreadySolved } = recordChallengeAttempt(challenge.id, true)
      setFeedback({
        type: 'success',
        title: alreadySolved
          ? 'Correct — already recorded'
          : `Intercept cracked (+${pointsAwarded} pts)`,
        detail: `Plaintext: "${challenge.solution}"`,
      })
      toast.success(alreadySolved ? 'Verified' : `Solved ${meta.label} Level ${challenge.level}`)
    } else {
      recordChallengeAttempt(challenge.id, false)
      setFeedback({
        type: 'error',
        title: 'Incorrect plaintext',
        detail: buildWrongAnswerFeedback(challenge, cleanedUser),
      })
    }
  }

  const goToLevel = (index: number) => {
    const clamped = Math.min(Math.max(0, index), tierChallenges.length - 1)
    setCurrentLevel(activeDifficulty, clamped)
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

  return (
    <div className="flex flex-col gap-4 animate-cq-enter sm:gap-5">
      <div className="flex items-baseline justify-between gap-4">
        <h1 className="text-[20px] font-semibold leading-[1.2] tracking-[-0.015em] text-foreground sm:text-[24px]">
          Challenges
        </h1>
        <span className="text-[14px] text-muted-foreground tabular-nums">
          {tierSolvedCount} of {tierChallenges.length} solved
        </span>
      </div>

      {/* Underline Difficulty Tabs */}
      <div
        role="tablist"
        aria-label="Challenge difficulty tiers"
        className="flex items-center gap-6 overflow-x-auto border-b border-border"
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
              onClick={() => switchDifficulty(diff)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault()
                  const nextIdx =
                    e.key === 'ArrowRight'
                      ? (idx + 1) % DIFFICULTIES.length
                      : (idx - 1 + DIFFICULTIES.length) % DIFFICULTIES.length
                  switchDifficulty(DIFFICULTIES[nextIdx])
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
                  tabs?.[nextIdx]?.focus()
                }
              }}
              className={cn(
                'relative flex min-h-10 shrink-0 items-center gap-2 rounded-t-[6px] pb-3 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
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

      {/* Mobile horizontal level strip */}
      <div className="flex gap-2 overflow-x-auto pb-2 lg:hidden">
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
                'flex h-10 shrink-0 items-center gap-1.5 rounded-[6px] border px-3 text-[14px] tabular-nums transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                active
                  ? 'border-foreground bg-raised font-medium text-foreground'
                  : solved
                    ? 'border-solved/60 bg-solved/10 text-solved'
                    : 'border-input bg-surface text-muted-foreground hover:bg-raised hover:text-foreground',
              )}
            >
              {solved && <CheckIcon className="size-4 text-solved" aria-hidden="true" />}
              <span>{item.level}</span>
            </button>
          )
        })}
      </div>

      {/* Asymmetric Investigation Split */}
      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-12">
        {/* Desktop Level Rail */}
        <aside className="hidden border-r border-border pr-6 lg:block" aria-label="Level list">
          <div className="mb-3 flex items-center justify-between text-[14px] text-muted-foreground">
            <span>{meta.label} levels</span>
            <span className="tabular-nums">
              {tierSolvedCount} of {tierChallenges.length}
            </span>
          </div>
          <div className="mb-4 h-[3px] w-full overflow-hidden rounded-full bg-raised">
            <div
              className={cn('h-full transition-all duration-300', meta.barClass)}
              style={{ width: `${Math.round((tierSolvedCount / tierChallenges.length) * 100)}%` }}
            />
          </div>
          <nav className="flex max-h-[540px] flex-col gap-1 overflow-y-auto pr-1">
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
                    'flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                    active
                      ? 'bg-raised text-foreground'
                      : 'text-muted-foreground hover:bg-raised/60 hover:text-foreground',
                  )}
                >
                  <span className="w-6 shrink-0 text-[14px] tabular-nums">
                    {item.level}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className={cn('truncate text-[14px]', active && 'font-medium')}>
                      {item.title}
                    </span>
                    <span className="truncate text-[14px] text-muted-foreground">
                      {item.cipherType}
                    </span>
                  </div>
                  {solved && <CheckIcon className="size-4 shrink-0 text-solved" aria-label="Solved" />}
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Focused Puzzle Desk */}
        <section className="flex min-w-0 flex-col gap-6">
          {isTierComplete && (
            <div className="flex items-center gap-3 border-l-2 border-solved bg-solved/10 px-4 py-3 text-[14px] text-foreground">
              <CheckIcon className="size-4 shrink-0 text-solved" aria-hidden="true" />
              <span>
                {meta.label} tier complete ({tierChallenges.length} of {tierChallenges.length}). Replay any level or move to the next tier.
              </span>
            </div>
          )}

          {/* Header & Briefing */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px] text-muted-foreground">
              <span className="tabular-nums">
                Level {challenge.level} of {tierChallenges.length}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-foreground">{challenge.cipherType}</span>
              <span aria-hidden="true">·</span>
              <span>{challenge.category}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{meta.pointsPerChallenge} pts</span>
              {isCurrentSolved && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1.5 font-medium text-solved">
                    <CheckIcon className="size-4" aria-hidden="true" />
                    Solved
                  </span>
                </>
              )}
            </div>
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground sm:text-[24px]">
              {challenge.title}
            </h2>
            <p className="max-w-[66ch] text-[16px] leading-[1.6] text-muted-foreground">
              {challenge.briefing}
            </p>
          </div>

          {/* Paper Tape Ciphertext Specimen */}
          <div className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-[14px] font-medium text-muted-foreground">
                Intercepted ciphertext
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {state.settings.showMetadata && (
                  <span className="text-[14px] text-muted-foreground tabular-nums">
                    {challenge.encryptedMessage.length} chars · {getUtf8ByteLength(challenge.encryptedMessage)} B
                  </span>
                )}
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
            <CipherTape ciphertext={challenge.encryptedMessage} solved={isCurrentSolved} />
          </div>

          {/* Answer Input Bar */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-2">
            <Label htmlFor="challenge-answer" className="text-[14px] font-medium text-foreground">
              Decoded plaintext
            </Label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <Input
                id="challenge-answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your decoded answer and press Enter..."
                aria-invalid={feedback?.type === 'error'}
                data-state={feedback?.type === 'success' ? 'success' : undefined}
                className="flex-1 font-mono"
                autoComplete="off"
                spellCheck={false}
              />
              <Button type="submit" className="shrink-0">
                Submit Answer
              </Button>
            </div>
          </form>

          {feedback && (
            <div
              role="status"
              className={cn(
                'flex items-start gap-3 border-l-2 px-4 py-3 text-[14px]',
                feedback.type === 'success'
                  ? 'border-solved bg-solved/10 text-foreground'
                  : 'border-error bg-error/10 text-foreground',
              )}
            >
              {feedback.type === 'success' ? (
                <CheckIcon className="mt-0.5 size-4 shrink-0 text-solved" aria-hidden="true" />
              ) : (
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0 text-error" aria-hidden="true" />
              )}
              <div className="flex flex-col gap-1">
                <span
                  className={cn(
                    'font-medium',
                    feedback.type === 'success' ? 'text-solved' : 'text-error',
                  )}
                >
                  {feedback.title}
                </span>
                <span className="text-muted-foreground">{feedback.detail}</span>
              </div>
            </div>
          )}

          {/* Quiet Hint Disclosure */}
          <div className="border-t border-border pt-4">
            <button
              type="button"
              onClick={handleRevealHint}
              className="inline-flex items-center gap-2 rounded-[6px] px-1 py-1 text-[14px] text-hint transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {hintVisible ? (
                <ChevronDownIcon className="size-4" aria-hidden="true" />
              ) : (
                <ChevronRightIcon className="size-4" aria-hidden="true" />
              )}
              <span>
                {hintVisible ? 'Hide hint' : hintUsed ? 'Show hint' : 'Need a hint? (−20% pts)'}
              </span>
            </button>
            {hintVisible && (
              <p className="mt-3 max-w-[66ch] border-l-2 border-hint pl-4 text-[14px] leading-[1.6] text-foreground">
                {challenge.hint}
              </p>
            )}
          </div>

          {/* Prev / Next Navigation & Reset */}
          <div className="flex flex-col gap-3 border-t border-border pt-4">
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
                {levelIdx >= tierChallenges.length - 1 && (
                  <span id="next-disabled-note" className="text-[14px] text-muted-foreground">
                    Final level in tier
                  </span>
                )}
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  disabled={levelIdx >= tierChallenges.length - 1}
                  aria-describedby={levelIdx >= tierChallenges.length - 1 ? 'next-disabled-note' : undefined}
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
                      Clears all solved checkmarks and activity entries for the {meta.label} tier in this browser.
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
