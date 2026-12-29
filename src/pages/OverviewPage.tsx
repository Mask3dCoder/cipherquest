import { useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { ArrowRightIcon, ArrowUpRightIcon, CheckIcon } from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { PlayableTapeDemo } from '@/components/overview/PlayableTapeDemo'
import { useApp } from '@/context/AppContext'
import {
  CHALLENGES,
  DIFFICULTIES,
  DIFFICULTY_META,
  getChallengesByDifficulty,
} from '@/data/challenges'
import { hasSavedProgress } from '@/lib/storage'
import { cn } from '@/lib/utils'

const DIRECTORY_LINKS = [
  {
    title: 'Encryption Lab',
    detail: 'Encrypt messages with AES-256-GCM or test classical ciphers.',
    path: '/encrypt',
  },
  {
    title: 'Decryption Lab',
    detail: 'Decrypt payloads or inspect all 25 Caesar shifts.',
    path: '/decrypt',
  },
  {
    title: 'Cipher Explorer',
    detail: 'Compare methods, live examples, limits, and formulas.',
    path: '/explorer',
  },
  {
    title: 'Learning Centre',
    detail: 'Short guides paired with interactive examples and matching challenges.',
    path: '/learn',
  },
]

export function OverviewPage() {
  const navigate = useNavigate()
  const {
    state,
    activeDifficulty,
    setActiveDifficulty,
    setCurrentLevel,
    setOperatorName,
  } = useApp()

  const [nameDraft, setNameDraft] = useState('')
  const completedSet = new Set(state.completedIds)
  const returningVisitor = hasSavedProgress(state)

  // Find next unsolved challenge: check active tier first, then scan all tiers.
  const nextChallenge = (() => {
    const activeTier = getChallengesByDifficulty(activeDifficulty)
    const inActive = activeTier.find((c) => !completedSet.has(c.id))
    if (inActive) return inActive
    return CHALLENGES.find((c) => !completedSet.has(c.id)) ?? null
  })()

  const handleStartFirst = () => {
    setActiveDifficulty('beginner')
    setCurrentLevel('beginner', 0)
    navigate('/challenges')
  }

  const handleContinue = () => {
    if (!nextChallenge) {
      navigate('/challenges')
      return
    }
    setActiveDifficulty(nextChallenge.difficulty)
    setCurrentLevel(nextChallenge.difficulty, nextChallenge.level - 1)
    navigate('/challenges')
  }

  const handleSaveName = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = nameDraft.trim()
    if (!clean) return
    setOperatorName(clean)
    setNameDraft('')
    toast.success(`Name saved as "${clean}"`)
  }

  if (!returningVisitor) {
    return (
      <div className="mx-auto flex w-full max-w-[760px] flex-col gap-10 animate-cq-enter py-2 sm:py-6">
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1
              tabIndex={-1}
              className="w-fit rounded-[4px] text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Welcome to CipherQuest.
            </h1>
            <p className="max-w-[62ch] text-[16px] leading-[1.6] text-muted-foreground">
              Solve 50 cipher and encoding puzzles, try real browser encryption, and learn how modern secrecy works.
            </p>
          </div>

          <PlayableTapeDemo />

          <div>
            <Button type="button" size="lg" onClick={handleStartFirst}>
              Solve your first cipher
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </section>

        <section aria-label="More tools" className="flex flex-col border-t border-border">
          {DIRECTORY_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group -mx-3 flex items-baseline justify-between gap-4 rounded-[6px] border-b border-border px-3 py-4 transition-colors hover:bg-raised/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[16px] font-medium text-foreground">{item.title}</span>
                <span className="text-[14px] text-muted-foreground">{item.detail}</span>
              </div>
              <ArrowUpRightIcon
                className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                aria-hidden="true"
              />
            </Link>
          ))}
        </section>
      </div>
    )
  }

  return (
    <div className="grid gap-12 animate-cq-enter lg:grid-cols-12 lg:gap-12">
      {/* Left: Continue CTA & Tier Progress */}
      <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
        <section className="flex flex-col gap-4">
          <div className="flex flex-col gap-2">
            <h1
              tabIndex={-1}
              className="w-fit rounded-[4px] text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Welcome back{state.operatorName ? `, ${state.operatorName}` : ''}.
            </h1>
            <p className="max-w-[60ch] text-[16px] leading-[1.6] text-muted-foreground">
              {nextChallenge
                ? `Pick up where you left off in ${DIFFICULTY_META[nextChallenge.difficulty].label}.`
                : 'You solved all 50 challenges. Replay any puzzle or explore the labs.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button type="button" size="lg" onClick={handleContinue}>
              {nextChallenge
                ? `Continue: Level ${nextChallenge.level}, ${nextChallenge.title}`
                : 'Browse challenges'}
              <ArrowRightIcon data-icon="inline-end" />
            </Button>
          </div>
        </section>

        {/* Progress by tier */}
        <section className="flex flex-col gap-4 border-t border-border pt-6">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
              Progress by tier
            </h2>
            <Link
              to="/progress"
              className="rounded-[4px] text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View progress
            </Link>
          </div>
          <div className="flex flex-col gap-4">
            {DIFFICULTIES.map((diff) => {
              const meta = DIFFICULTY_META[diff]
              const list = getChallengesByDifficulty(diff)
              const solved = list.filter((c) => completedSet.has(c.id)).length
              const pct = Math.round((solved / list.length) * 100)
              return (
                <Link
                  key={diff}
                  to="/challenges"
                  onClick={() => setActiveDifficulty(diff)}
                  className="group flex flex-col gap-2 rounded-[6px] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                >
                  <div className="flex items-center justify-between text-[14px]">
                    <span className="flex items-center gap-2 font-medium text-foreground">
                      <span className={cn('size-2 rounded-full', meta.barClass)} aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {solved} of {list.length} solved
                    </span>
                  </div>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-raised">
                    <div
                      className={cn('h-full transition-all duration-300', meta.barClass)}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </Link>
              )
            })}
          </div>
        </section>

        {/* Optional name prompt only after first solve */}
        {state.completedIds.length >= 1 && !state.operatorName && (
          <section className="flex flex-col gap-3 border-t border-border pt-6">
            <div className="flex flex-col gap-1">
              <h2 className="text-[16px] font-semibold text-foreground">Your name (optional)</h2>
              <p className="text-[14px] text-muted-foreground">
                Personalise your local progress summary. Stored only in this browser.
              </p>
            </div>
            <form onSubmit={handleSaveName} className="flex max-w-sm gap-2">
              <Input
                value={nameDraft}
                onChange={(e) => setNameDraft(e.target.value)}
                placeholder="Your name"
                aria-label="Your name"
                maxLength={32}
                className="flex-1"
              />
              <Button type="submit" variant="outline" size="default">
                Save
              </Button>
            </form>
          </section>
        )}
      </div>

      {/* Right: Tools & Recent Activity */}
      <aside className="flex min-w-0 flex-col gap-8 lg:col-span-5 lg:border-l lg:border-border lg:pl-8">
        <section className="flex flex-col gap-3">
          <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">Tools</h2>
          <div className="flex flex-col border-t border-border">
            {DIRECTORY_LINKS.map((item) => (
              <Link
                key={item.path}
                to={item.path}
                className="group flex items-baseline justify-between gap-3 border-b border-border py-3.5 transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <span className="text-[15px] font-medium text-foreground">{item.title}</span>
                <ArrowUpRightIcon
                  className="size-4 shrink-0 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground"
                  aria-hidden="true"
                />
              </Link>
            ))}
          </div>
        </section>

        {state.activityLog.length > 0 && (
          <section className="flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Recent solves
              </h2>
              <Link
                to="/progress"
                className="rounded-[4px] text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                All progress
              </Link>
            </div>
            <ul className="flex flex-col divide-y divide-border border-y border-border">
              {state.activityLog.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckIcon className="size-4 shrink-0 text-solved" aria-hidden="true" />
                    <span className="truncate text-[14px] text-foreground">{item.title}</span>
                  </div>
                  <span className="shrink-0 text-[14px] text-muted-foreground tabular-nums">
                    +{item.points}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </aside>
    </div>
  )
}
