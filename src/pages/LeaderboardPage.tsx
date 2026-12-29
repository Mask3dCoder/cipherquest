import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { CheckIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { PageHeader } from '@/components/shared/PageHeader'
import { useApp } from '@/context/AppContext'
import { DIFFICULTIES, DIFFICULTY_META, type Difficulty } from '@/data/challenges'
import { cn } from '@/lib/utils'

const ALL_ACHIEVEMENTS = [
  { name: 'First Crack', requirement: 'Solve any 1 challenge.' },
  { name: 'Beginner Cleared', requirement: 'Solve all 5 Beginner challenges.' },
  { name: 'Intermediate Cleared', requirement: 'Solve all 10 Intermediate challenges.' },
  { name: 'Advanced Cleared', requirement: 'Solve all 15 Advanced challenges.' },
  { name: 'Expert Cleared', requirement: 'Solve all 20 Expert challenges.' },
  { name: 'Blind Analyst', requirement: 'Solve 3 challenges without revealing a hint.' },
  { name: 'Cipher Polyglot', requirement: 'Solve 4 distinct cipher types.' },
  { name: 'Signal Veteran', requirement: 'Solve 25 total challenges.' },
  { name: 'Master Cryptanalyst', requirement: 'Solve all 50 CipherQuest challenges.' },
]

export function LeaderboardPage() {
  const { state, earnedAchievements } = useApp()
  const [filter, setFilter] = useState<'all' | Difficulty>('all')

  const rankedEntries = useMemo(() => {
    const filtered =
      filter === 'all'
        ? state.leaderboard
        : state.leaderboard.filter((e) => e.highestDifficulty === filter)

    return [...filtered].sort((a, b) => {
      if (b.score !== a.score) return b.score - a.score
      if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount
      return b.accuracy - a.accuracy
    })
  }, [state.leaderboard, filter])

  const earnedSet = new Set(earnedAchievements)

  return (
    <div className="flex flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Leaderboard"
        description="Local standings computed strictly from your verified solves in this browser. Shared cross-device rankings are not connected."
      />

      {/* Underline Tier Filter */}
      <div
        role="tablist"
        aria-label="Filter leaderboard by tier"
        className="flex items-center gap-6 overflow-x-auto border-b border-border"
      >
        {(['all', ...DIFFICULTIES] as Array<'all' | Difficulty>).map((val, idx, arr) => {
          const isActive = filter === val
          const label = val === 'all' ? 'All tiers' : DIFFICULTY_META[val].label
          return (
            <button
              key={val}
              type="button"
              role="tab"
              aria-selected={isActive}
              tabIndex={isActive ? 0 : -1}
              onClick={() => setFilter(val)}
              onKeyDown={(e) => {
                if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                  e.preventDefault()
                  const nextIdx =
                    e.key === 'ArrowRight'
                      ? (idx + 1) % arr.length
                      : (idx - 1 + arr.length) % arr.length
                  setFilter(arr[nextIdx])
                  const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
                  tabs?.[nextIdx]?.focus()
                }
              }}
              className={cn(
                'relative min-h-10 shrink-0 rounded-t-[6px] pb-3 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                isActive
                  ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground'
                  : 'text-muted-foreground hover:text-foreground',
              )}
            >
              {label}
            </button>
          )
        })}
      </div>

      {/* Standings Table */}
      {rankedEntries.length === 0 ? (
        <div className="flex flex-col items-start gap-4 py-8">
          <p className="text-[16px] text-foreground">No local entries recorded yet.</p>
          <p className="max-w-[66ch] text-[14px] leading-[1.6] text-muted-foreground">
            {filter === 'all'
              ? 'Solve your first intercept to log your handle, score, and accuracy in this browser.'
              : `No recorded operator has peaked in the ${DIFFICULTY_META[filter].label} tier yet.`}
          </p>
          <Button asChild size="default" variant="outline">
            <Link to="/challenges">Go to Challenges</Link>
          </Button>
        </div>
      ) : (
        <div className="overflow-x-auto border-b border-border">
          <Table>
            <TableHeader>
              <TableRow className="border-border hover:bg-transparent">
                <TableHead className="w-16 text-[14px] font-medium text-muted-foreground">Rank</TableHead>
                <TableHead className="text-[14px] font-medium text-muted-foreground">Operator</TableHead>
                <TableHead className="text-[14px] font-medium text-muted-foreground">Highest tier</TableHead>
                <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Solved</TableHead>
                <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Score</TableHead>
                <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Accuracy</TableHead>
                <TableHead className="text-[14px] font-medium text-muted-foreground">Achievements</TableHead>
                <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Last active</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {rankedEntries.map((entry, idx) => {
                const rank = idx + 1
                const meta = DIFFICULTY_META[entry.highestDifficulty]
                return (
                  <TableRow key={entry.id} className="border-border">
                    <TableCell className="text-[14px] tabular-nums text-muted-foreground">
                      <span className={cn(rank === 1 && 'font-medium text-foreground')}>
                        {rank}
                      </span>
                    </TableCell>
                    <TableCell className="text-[14px] font-medium text-foreground">
                      {entry.name}
                    </TableCell>
                    <TableCell className="text-[14px] text-muted-foreground">
                      <span className="inline-flex items-center gap-2">
                        <span className={cn('size-2 rounded-full', meta.barClass)} aria-hidden="true" />
                        <span>{meta.label}</span>
                        <span className="tabular-nums">L{entry.highestLevel}</span>
                      </span>
                    </TableCell>
                    <TableCell className="text-right text-[14px] tabular-nums text-foreground">
                      {entry.solvedCount}
                    </TableCell>
                    <TableCell className="text-right text-[14px] font-medium tabular-nums text-foreground">
                      {entry.score.toLocaleString()}
                    </TableCell>
                    <TableCell className="text-right text-[14px] tabular-nums text-muted-foreground">
                      {entry.accuracy}%
                    </TableCell>
                    <TableCell className="max-w-56 truncate text-[14px] text-muted-foreground">
                      {entry.achievements.length > 0 ? entry.achievements.join(', ') : '—'}
                    </TableCell>
                    <TableCell className="whitespace-nowrap text-right text-[14px] text-muted-foreground tabular-nums">
                      {(() => {
                        const d = new Date(entry.lastActive)
                        return Number.isNaN(d.getTime()) ? entry.lastActive : d.toLocaleDateString()
                      })()}
                    </TableCell>
                  </TableRow>
                )
              })}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Compact Achievements List */}
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between">
          <h2 className="text-[20px] font-semibold text-foreground">Achievements</h2>
          <span className="text-[14px] text-muted-foreground tabular-nums">
            {earnedAchievements.length} of {ALL_ACHIEVEMENTS.length} unlocked
          </span>
        </div>
        <div className="grid divide-y divide-border border-y border-border md:grid-cols-3 md:gap-x-8 md:divide-y-0">
          {ALL_ACHIEVEMENTS.map((ach) => {
            const unlocked = earnedSet.has(ach.name)
            return (
              <div
                key={ach.name}
                className="flex items-start justify-between gap-3 py-4 md:border-b md:border-border"
              >
                <div className="flex min-w-0 flex-col gap-1">
                  <span
                    className={cn(
                      'text-[14px] font-medium',
                      unlocked ? 'text-foreground' : 'text-muted-foreground',
                    )}
                  >
                    {ach.name}
                  </span>
                  <span className="text-[14px] text-muted-foreground">{ach.requirement}</span>
                </div>
                {unlocked && (
                  <span className="inline-flex shrink-0 items-center gap-1 text-[14px] font-medium text-solved">
                    <CheckIcon className="size-4" aria-hidden="true" />
                    Unlocked
                  </span>
                )}
              </div>
            )
          })}
        </div>
      </section>
    </div>
  )
}
