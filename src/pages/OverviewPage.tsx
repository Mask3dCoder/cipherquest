import { useState } from 'react'
import { Link } from 'react-router-dom'
import {
  ArrowUpRightIcon,
  CheckIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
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
    title: 'Cipher Challenges',
    detail: 'Solve 50 verified intercepts across Caesar, Vigenère, Morse, binary, and chained transforms.',
    path: '/challenges',
    meta: '50 levels',
  },
  {
    title: 'Encryption Lab',
    detail: 'Encrypt messages with Web Crypto AES-256-GCM or inspect classical ciphers and encodings.',
    path: '/encrypt',
    meta: 'AES-256-GCM',
  },
  {
    title: 'Decryption Lab',
    detail: 'Verify authenticated payloads or run exhaustive 25-shift Caesar brute force.',
    path: '/decrypt',
    meta: 'Fail-closed',
  },
  {
    title: 'Cipher Explorer',
    detail: 'Compare algorithms, key spaces, formulas, and honest security limitations.',
    path: '/explorer',
    meta: '10 references',
  },
  {
    title: 'Learning Centre',
    detail: 'Editorial guides, interactive demos, Morse chart, and searchable glossary.',
    path: '/learn',
    meta: 'Guide',
  },
]

export function OverviewPage() {
  const {
    state,
    setActiveDifficulty,
    setOperatorName,
    successRate,
    operatorRank,
    totalScore,
  } = useApp()

  const [handleDraft, setHandleDraft] = useState('')
  const completedSet = new Set(state.completedIds)
  const totalChallenges = CHALLENGES.length
  const totalSolved = state.completedIds.length
  const returningVisitor = hasSavedProgress(state)

  const handleSaveName = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = handleDraft.trim()
    if (!clean) return
    setOperatorName(clean)
    setHandleDraft('')
    toast.success(`Handle set to "${clean}"`)
  }

  return (
    <div className="grid gap-12 animate-cq-enter lg:grid-cols-12 lg:gap-12">
      {/* Left: Editorial Welcome & Minimal Directory */}
      <div className="flex min-w-0 flex-col gap-8 lg:col-span-7">
        <section className="flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground">
              {returningVisitor ? 'Welcome back to CipherQuest.' : 'Welcome to CipherQuest.'}
            </h1>
            <p className="max-w-[66ch] text-[16px] leading-[1.6] text-muted-foreground">
              Explore the hidden language of information. Crack classical intercepts, run real Web Crypto encryption, and study how modern secrecy works.
            </p>
            <p className="text-[14px] italic text-muted-foreground">
              &ldquo;Every code has a key, can you find it?&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Button asChild size="default">
              <Link to="/challenges">Start Challenges</Link>
            </Button>
            <Button asChild variant="outline" size="default">
              <Link to="/encrypt">Open Encryption Lab</Link>
            </Button>
          </div>
        </section>

        <section aria-label="Workspaces" className="flex flex-col border-t border-border">
          {DIRECTORY_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group -mx-3 flex items-baseline justify-between gap-4 rounded-[6px] border-b border-border px-3 py-4 transition-colors hover:bg-raised/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <div className="flex min-w-0 flex-col gap-1">
                <span className="text-[16px] font-medium text-foreground">
                  {item.title}
                </span>
                <span className="max-w-[60ch] text-[14px] leading-[1.55] text-muted-foreground">
                  {item.detail}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[14px] text-muted-foreground">
                <span className="hidden tabular-nums sm:inline">
                  {item.path === '/challenges' ? `${totalSolved}/${totalChallenges}` : item.meta}
                </span>
                <ArrowUpRightIcon className="size-4 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" aria-hidden="true" />
              </div>
            </Link>
          ))}
        </section>
      </div>

      {/* Right: Quiet Telemetry & Activity Rail */}
      <aside className="flex min-w-0 flex-col gap-8 lg:col-span-5 lg:border-l lg:border-border lg:pl-8">
        {/* Operator Identity */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">Operator</h2>
            {state.operatorName && (
              <span className="text-[14px] text-muted-foreground tabular-nums">
                {totalScore.toLocaleString()} pts
              </span>
            )}
          </div>
          {!state.operatorName ? (
            <form onSubmit={handleSaveName} className="flex gap-2">
              <Input
                value={handleDraft}
                onChange={(e) => setHandleDraft(e.target.value)}
                placeholder="Set operator handle..."
                aria-label="Operator handle"
                maxLength={32}
                className="flex-1"
              />
              <Button type="submit" variant="outline" size="default" className="shrink-0">
                Initialize
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-2 text-[16px] font-medium text-foreground">
              <CheckIcon className="size-4 text-solved" aria-hidden="true" />
              <span>{state.operatorName}</span>
            </div>
          )}
        </section>

        {/* Minimal 3-stat readout */}
        <section
          aria-label="Session summary"
          className="grid grid-cols-3 gap-4 border-y border-border py-6"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Solved</span>
            <span className="text-[20px] font-semibold tabular-nums text-foreground">
              {totalSolved}
              <span className="text-[14px] font-normal text-muted-foreground">/{totalChallenges}</span>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Success rate</span>
            <span className="text-[20px] font-semibold tabular-nums text-foreground">
              {successRate === null ? '—' : `${successRate}%`}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Local rank</span>
            <span className="text-[20px] font-semibold tabular-nums text-foreground">
              {operatorRank === null ? '—' : `#${operatorRank}`}
            </span>
          </div>
        </section>

        {/* Slim Tier Progress */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">Tier progression</h2>
            <Link
              to="/challenges"
              className="rounded-[4px] text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              View all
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
                    <span className="flex items-center gap-2 text-foreground group-hover:text-foreground">
                      <span className={cn('size-2 rounded-full', meta.barClass)} aria-hidden="true" />
                      {meta.label}
                    </span>
                    <span className="text-muted-foreground tabular-nums">
                      {solved} of {list.length}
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

        {/* Recent Activity */}
        <section className="flex flex-col gap-4">
          <div className="flex items-center justify-between">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">Recent activity</h2>
            <Link
              to="/leaderboard"
              className="rounded-[4px] text-[14px] text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              Leaderboard
            </Link>
          </div>

          {state.activityLog.length === 0 ? (
            <p className="text-[14px] leading-[1.6] text-muted-foreground">
              No solves logged yet. Crack your first intercept in Beginner to record local activity and accuracy.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border border-y border-border">
              {state.activityLog.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-3">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckIcon className="size-4 shrink-0 text-solved" aria-hidden="true" />
                    <span className="truncate text-[14px] text-foreground">
                      {item.title}
                    </span>
                    <span className="hidden truncate text-[14px] text-muted-foreground sm:inline">
                      {item.cipherType}
                    </span>
                  </div>
                  <span className="shrink-0 text-[14px] text-muted-foreground tabular-nums">
                    +{item.points}
                  </span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </aside>
    </div>
  )
}
