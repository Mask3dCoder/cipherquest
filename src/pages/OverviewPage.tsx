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
    <div className="grid gap-12 animate-cq-enter lg:grid-cols-12 lg:gap-10">
      {/* Left: Editorial Welcome & Minimal Directory */}
      <div className="flex min-w-0 flex-col gap-10 lg:col-span-7">
        <section className="flex flex-col gap-5">
          <div className="flex flex-col gap-2.5">
            <h1 className="text-[32px] font-medium leading-[1.15] tracking-[-0.035em] text-foreground sm:text-[40px]">
              {returningVisitor ? 'Welcome back to CipherQuest.' : 'Welcome to CipherQuest.'}
            </h1>
            <p className="max-w-[54ch] text-[15px] leading-relaxed text-muted-foreground">
              Explore the hidden language of information. Crack classical intercepts, run real Web Crypto encryption, and study how modern secrecy works.
            </p>
            <p className="font-mono text-[12px] text-muted-foreground/80">
              &ldquo;Every code has a key, can you find it?&rdquo;
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 pt-1">
            <Button asChild size="sm" className="h-9 px-4">
              <Link to="/challenges">Start Challenges</Link>
            </Button>
            <Button asChild variant="outline" size="sm" className="h-9 px-4">
              <Link to="/encrypt">Open Encryption Lab</Link>
            </Button>
          </div>
        </section>

        <section aria-label="Workspaces" className="flex flex-col border-t border-border">
          {DIRECTORY_LINKS.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className="group flex items-baseline justify-between gap-4 border-b border-border py-4 transition-colors hover:bg-white/[0.02] focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring -mx-3 px-3 rounded-sm"
            >
              <div className="flex min-w-0 flex-col gap-0.5">
                <span className="text-[14px] font-medium text-foreground group-hover:text-foreground">
                  {item.title}
                </span>
                <span className="text-[13px] leading-relaxed text-muted-foreground">
                  {item.detail}
                </span>
              </div>
              <div className="flex shrink-0 items-center gap-2 text-[12px] text-muted-foreground">
                <span className="hidden font-mono text-[11px] sm:inline">
                  {item.path === '/challenges' ? `${totalSolved}/${totalChallenges}` : item.meta}
                </span>
                <ArrowUpRightIcon className="size-3.5 transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
              </div>
            </Link>
          ))}
        </section>
      </div>

      {/* Right: Quiet Telemetry & Activity Rail */}
      <aside className="flex min-w-0 flex-col gap-8 lg:col-span-5 lg:border-l lg:border-border lg:pl-10">
        {/* Operator Identity */}
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <span className="text-[12px] font-medium text-muted-foreground">Operator</span>
            {state.operatorName && (
              <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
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
                className="h-9 flex-1 bg-card text-[13px]"
              />
              <Button type="submit" variant="secondary" size="sm" className="h-9 shrink-0">
                Initialize
              </Button>
            </form>
          ) : (
            <div className="flex items-center gap-2 text-[15px] font-medium text-foreground">
              <span className="size-1.5 rounded-full bg-signal-green" />
              <span>{state.operatorName}</span>
            </div>
          )}
        </section>

        {/* Minimal 3-stat readout */}
        <section
          aria-label="Session summary"
          className="grid grid-cols-3 gap-4 border-y border-border py-5"
        >
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-muted-foreground">Solved</span>
            <span className="font-mono text-lg font-medium tabular-nums text-foreground">
              {totalSolved}
              <span className="text-[12px] text-muted-foreground">/{totalChallenges}</span>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-muted-foreground">Success rate</span>
            <span className="font-mono text-lg font-medium tabular-nums text-foreground">
              {successRate === null ? '—' : `${successRate}%`}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[11px] text-muted-foreground">Local rank</span>
            <span className="font-mono text-lg font-medium tabular-nums text-foreground">
              {operatorRank === null ? '—' : `#${operatorRank}`}
            </span>
          </div>
        </section>

        {/* Slim Tier Progress */}
        <section className="flex flex-col gap-3.5">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-muted-foreground">Tier progression</h2>
            <Link
              to="/challenges"
              className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
            >
              View all
            </Link>
          </div>
          <div className="flex flex-col gap-3">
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
                  className="group flex flex-col gap-1.5"
                >
                  <div className="flex items-center justify-between text-[13px]">
                    <span className="flex items-center gap-2 text-foreground/90 group-hover:text-foreground">
                      <span className={cn('size-1.5 rounded-full', meta.barClass)} />
                      {meta.label}
                    </span>
                    <span className="font-mono text-[11px] text-muted-foreground tabular-nums">
                      {solved}/{list.length}
                    </span>
                  </div>
                  <div className="h-[2px] w-full overflow-hidden bg-muted">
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
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h2 className="text-[12px] font-medium text-muted-foreground">Recent activity</h2>
            <Link
              to="/leaderboard"
              className="text-[12px] text-muted-foreground transition-colors hover:text-foreground"
            >
              Leaderboard
            </Link>
          </div>

          {state.activityLog.length === 0 ? (
            <p className="text-[13px] leading-relaxed text-muted-foreground">
              No solves logged yet. Crack your first intercept in Beginner to record local activity and accuracy.
            </p>
          ) : (
            <ul className="flex flex-col divide-y divide-border border-y border-border">
              {state.activityLog.slice(0, 5).map((item) => (
                <li key={item.id} className="flex items-center justify-between gap-3 py-2.5">
                  <div className="flex min-w-0 items-center gap-2">
                    <CheckIcon className="size-3.5 shrink-0 text-signal-green" />
                    <span className="truncate text-[13px] text-foreground">
                      {item.title}
                    </span>
                    <span className="hidden truncate text-[11px] text-muted-foreground sm:inline">
                      {item.cipherType}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-muted-foreground tabular-nums">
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
