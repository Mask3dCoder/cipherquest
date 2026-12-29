import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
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
import { CopyButton } from '@/components/shared/CopyButton'
import { PageHeader } from '@/components/shared/PageHeader'
import { useApp } from '@/context/AppContext'
import {
  DIFFICULTIES,
  DIFFICULTY_META,
  getChallengesByDifficulty,
  type Difficulty,
} from '@/data/challenges'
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
      const hints: string[] = []
      if (cleanedUser.length !== expected.length) {
        hints.push(`Expected ${expected.length} characters (you entered ${cleanedUser.length}).`)
      }
      if (cleanedUser.includes('  ')) {
        hints.push('Remove extra consecutive spaces.')
      }
      const userWords = cleanedUser.split(/\s+/).length
      const expectedWords = expected.split(/\s+/).length
      if (userWords !== expectedWords) {
        hints.push(`Check word boundaries: expected ${expectedWords} word(s).`)
      }
      if (hints.length === 0) {
        hints.push('Length and word count match — double-check your shifts or character lookup.')
      }
      setFeedback({
        type: 'error',
        title: 'Incorrect plaintext',
        detail: hints.join(' '),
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
    })
    navigate('/decrypt')
  }

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Challenges"
        description="50 verified intercepts across four tiers. Select a level, inspect the payload, and submit the decoded plaintext."
        actions={
          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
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
        }
      />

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
                'relative flex min-h-9 shrink-0 items-center gap-2 pb-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-t-sm',
                isActive
                  ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              <span className={cn('size-1.5 rounded-full', dMeta.barClass, !isActive && 'opacity-55')} />
              <span>{dMeta.label}</span>
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {solved}/{list.length}
              </span>
            </button>
          )
        })}
      </div>

      {/* Mobile horizontal level strip */}
      <div className="flex gap-1.5 overflow-x-auto pb-1 lg:hidden">
        {tierChallenges.map((item, idx) => {
          const solved = completedSet.has(item.id)
          const active = idx === levelIdx
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => goToLevel(idx)}
              className={cn(
                'flex h-9 shrink-0 items-center gap-1 rounded-md border px-2.5 font-mono text-xs tabular-nums transition-colors',
                active
                  ? 'border-foreground/40 bg-muted text-foreground font-medium'
                  : solved
                    ? 'border-signal-green/30 bg-signal-green/10 text-signal-green'
                    : 'border-border text-muted-foreground',
              )}
            >
              {solved && <CheckIcon className="size-3 text-signal-green" />}
              <span>{String(item.level).padStart(2, '0')}</span>
            </button>
          )
        })}
      </div>

      {/* Asymmetric Investigation Split */}
      <div className="grid gap-8 lg:grid-cols-[260px_1fr] lg:gap-10">
        {/* Desktop Intercept Queue */}
        <aside className="hidden border-r border-border pr-6 lg:block" aria-label="Level list">
          <div className="mb-3 flex items-center justify-between text-[12px] text-muted-foreground">
            <span>{meta.label} queue</span>
            <span className="font-mono tabular-nums">
              {tierSolvedCount}/{tierChallenges.length}
            </span>
          </div>
          <div className="mb-4 h-[2px] w-full overflow-hidden bg-muted">
            <div
              className={cn('h-full transition-all duration-300', meta.barClass)}
              style={{ width: `${Math.round((tierSolvedCount / tierChallenges.length) * 100)}%` }}
            />
          </div>
          <nav className="flex max-h-[540px] flex-col gap-0.5 overflow-y-auto pr-1">
            {tierChallenges.map((item, idx) => {
              const solved = completedSet.has(item.id)
              const active = idx === levelIdx
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => goToLevel(idx)}
                  className={cn(
                    'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                    active
                      ? 'bg-muted text-foreground'
                      : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                  )}
                >
                  <span className="w-5 shrink-0 font-mono text-[11px] tabular-nums opacity-70">
                    {String(item.level).padStart(2, '0')}
                  </span>
                  <div className="flex min-w-0 flex-1 flex-col">
                    <span className={cn('truncate text-[13px]', active && 'font-medium')}>
                      {item.title}
                    </span>
                    <span className="truncate text-[11px] text-muted-foreground">
                      {item.cipherType}
                    </span>
                  </div>
                  {solved && <CheckIcon className="size-3.5 shrink-0 text-signal-green" />}
                </button>
              )
            })}
          </nav>
        </aside>

        {/* Focused Investigation Dossier */}
        <section className="flex min-w-0 flex-col gap-6">
          {isTierComplete && (
            <div className="flex items-center gap-2.5 border-l-2 border-signal-green bg-signal-green/5 px-4 py-2.5 text-[13px] text-foreground">
              <CheckIcon className="size-4 shrink-0 text-signal-green" />
              <span>
                {meta.label} tier complete ({tierChallenges.length}/{tierChallenges.length}). Replay any level or move to the next tier.
              </span>
            </div>
          )}

          {/* Header & Briefing */}
          <div className="flex flex-col gap-2">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px] text-muted-foreground">
              <span className="font-mono tabular-nums">
                Level {String(challenge.level).padStart(2, '0')} of {String(tierChallenges.length).padStart(2, '0')}
              </span>
              <span className="text-border">·</span>
              <span className="text-foreground/90">{challenge.cipherType}</span>
              <span className="text-border">·</span>
              <span>{challenge.category}</span>
              <span className="text-border">·</span>
              <span className="font-mono tabular-nums">{meta.pointsPerChallenge} pts</span>
              {isCurrentSolved && (
                <>
                  <span className="text-border">·</span>
                  <span className="inline-flex items-center gap-1 font-medium text-signal-green">
                    <CheckIcon className="size-3.5" />
                    Solved
                  </span>
                </>
              )}
            </div>
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-foreground">
              {challenge.title}
            </h2>
            <p className="max-w-[65ch] text-[14px] leading-relaxed text-muted-foreground">
              {challenge.briefing}
            </p>
          </div>

          {/* Recessed Ciphertext Specimen */}
          <div className="overflow-hidden rounded-lg border border-border bg-surface-recessed">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border bg-secondary/70 px-4 py-2.5">
              <span className="text-[12px] font-medium text-muted-foreground">
                Intercepted ciphertext
              </span>
              <div className="flex flex-wrap items-center gap-2">
                {state.settings.showMetadata && (
                  <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                    {challenge.encryptedMessage.length} chars · {getUtf8ByteLength(challenge.encryptedMessage)} B
                  </span>
                )}
                <CopyButton
                  value={challenge.encryptedMessage}
                  label="Copy"
                  toastMessage="Ciphertext copied"
                  variant="ghost"
                  size="xs"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="xs"
                  onClick={sendToDecryptLab}
                  className="text-muted-foreground hover:text-foreground"
                >
                  <UnlockIcon data-icon="inline-start" />
                  Open in Lab
                </Button>
              </div>
            </div>
            <div className="overflow-x-auto px-5 py-7 sm:px-6 sm:py-8">
              <p
                className={cn(
                  'select-all break-all font-mono text-lg leading-relaxed tracking-wide sm:text-[22px]',
                  isCurrentSolved ? 'text-signal-green' : 'text-foreground',
                )}
              >
                {challenge.encryptedMessage}
              </p>
            </div>
          </div>

          {/* Answer Input Bar */}
          <form onSubmit={handleSubmit} className="flex flex-col gap-2.5">
            <Label htmlFor="challenge-answer" className="text-[13px] font-medium text-foreground">
              Decoded plaintext
            </Label>
            <div className="flex flex-col gap-2.5 sm:flex-row">
              <Input
                id="challenge-answer"
                value={answer}
                onChange={(e) => setAnswer(e.target.value)}
                placeholder="Type your decoded answer and press Enter..."
                className="h-10 flex-1 bg-card font-mono text-[13px]"
                autoComplete="off"
                spellCheck={false}
              />
              <Button type="submit" className="h-10 shrink-0 px-5">
                Submit Answer
              </Button>
            </div>
          </form>

          {feedback && (
            <div
              role="status"
              className={cn(
                'flex flex-col gap-0.5 border-l-2 px-4 py-2.5 text-[13px]',
                feedback.type === 'success'
                  ? 'border-signal-green bg-signal-green/6 text-foreground'
                  : 'border-destructive bg-destructive/6 text-foreground',
              )}
            >
              <span
                className={cn(
                  'font-medium',
                  feedback.type === 'success' ? 'text-signal-green' : 'text-destructive',
                )}
              >
                {feedback.title}
              </span>
              <span className="text-muted-foreground">{feedback.detail}</span>
            </div>
          )}

          {/* Quiet Hint Disclosure */}
          <div className="border-t border-border/70 pt-4">
            <button
              type="button"
              onClick={handleRevealHint}
              className="inline-flex items-center gap-1.5 text-[13px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none"
            >
              {hintVisible ? (
                <ChevronDownIcon className="size-3.5" />
              ) : (
                <ChevronRightIcon className="size-3.5" />
              )}
              <span>
                {hintVisible ? 'Hide hint' : hintUsed ? 'Show hint' : 'Need a hint? (−20% pts)'}
              </span>
            </button>
            {hintVisible && (
              <p className="mt-2.5 max-w-[65ch] border-l-2 border-signal-amber/60 pl-3.5 text-[13px] leading-relaxed text-muted-foreground">
                {challenge.hint}
              </p>
            )}
          </div>

          {/* Prev / Next Navigation */}
          <div className="mt-2 flex items-center justify-between border-t border-border pt-4">
            <Button
              type="button"
              variant="ghost"
              size="sm"
              disabled={levelIdx === 0}
              onClick={() => goToLevel(levelIdx - 1)}
              className="text-muted-foreground hover:text-foreground"
            >
              <ArrowLeftIcon data-icon="inline-start" />
              Previous
            </Button>
            <Button
              type="button"
              variant={isCurrentSolved && levelIdx < tierChallenges.length - 1 ? 'default' : 'ghost'}
              size="sm"
              disabled={levelIdx >= tierChallenges.length - 1}
              onClick={() => goToLevel(levelIdx + 1)}
            >
              Next level
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </section>
      </div>
    </div>
  )
}
