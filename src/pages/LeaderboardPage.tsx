import { useMemo } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRightIcon, CheckIcon, LockIcon } from 'lucide-react'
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
import {
  CHALLENGES,
  DIFFICULTIES,
  DIFFICULTY_META,
  getChallengesByDifficulty,
} from '@/data/challenges'
import { computeAchievementProgress } from '@/lib/storage'
import { cn } from '@/lib/utils'

export function LeaderboardPage() {
  const { state, setActiveDifficulty, totalScore, successRate } = useApp()

  const completedSet = useMemo(() => new Set(state.completedIds), [state.completedIds])
  const achievements = useMemo(
    () => computeAchievementProgress(state.completedIds, state.hintUsedIds),
    [state.completedIds, state.hintUsedIds],
  )
  const unlockedCount = achievements.filter((a) => a.unlocked).length

  const sortedRecords = useMemo(
    () =>
      [...state.leaderboard].sort((a, b) => {
        if (b.score !== a.score) return b.score - a.score
        if (b.solvedCount !== a.solvedCount) return b.solvedCount - a.solvedCount
        return b.accuracy - a.accuracy
      }),
    [state.leaderboard],
  )

  return (
    <div className="flex flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Progress"
        description={
          state.operatorName
            ? `Saved only in this browser for ${state.operatorName}. No account or server sync.`
            : 'Saved only in this browser. No account or server sync.'
        }
      />

      {/* Overall Summary */}
      {state.completedIds.length === 0 && state.attempts.total === 0 ? (
        <section className="flex flex-col items-start gap-4 border-y border-border py-8">
          <p className="text-[16px] text-foreground">No progress recorded yet.</p>
          <p className="max-w-[60ch] text-[14px] leading-[1.6] text-muted-foreground">
            Solve your first challenge to start tracking solved counts, accuracy, and achievements in this browser.
          </p>
          <Button asChild size="default">
            <Link to="/challenges">
              Solve your first cipher
              <ArrowRightIcon data-icon="inline-end" />
            </Link>
          </Button>
        </section>
      ) : (
        <section className="grid grid-cols-1 gap-6 border-y border-border py-6 sm:grid-cols-3">
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Solved</span>
            <span className="text-[28px] font-semibold tabular-nums text-foreground">
              {state.completedIds.length}{' '}
              <span className="text-[16px] font-normal text-muted-foreground">
                of {CHALLENGES.length}
              </span>
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Points</span>
            <span className="text-[28px] font-semibold tabular-nums text-foreground">
              {totalScore.toLocaleString()}
            </span>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-[14px] text-muted-foreground">Accuracy</span>
            <span className="text-[28px] font-semibold tabular-nums text-foreground">
              {successRate === null ? '—' : `${successRate}%`}
              {state.attempts.total > 0 && (
                <span className="ml-2 text-[14px] font-normal text-muted-foreground">
                  ({state.attempts.correct} of {state.attempts.total} attempts)
                </span>
              )}
            </span>
          </div>
        </section>
      )}

      {/* Solved counts per tier */}
      <section className="flex flex-col gap-4">
        <h2 className="text-[20px] font-semibold text-foreground">Solved by tier</h2>
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
                className="flex flex-col gap-2.5 rounded-[6px] border border-border bg-surface p-4 transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="flex items-center gap-2 text-[14px] font-medium text-foreground">
                    <span className={cn('size-2 rounded-full', meta.barClass)} aria-hidden="true" />
                    {meta.label}
                  </span>
                  <span className="text-[14px] text-muted-foreground tabular-nums">{pct}%</span>
                </div>
                <span className="text-[20px] font-semibold tabular-nums text-foreground">
                  {solved} of {list.length}
                </span>
                <div className="h-[3px] w-full overflow-hidden rounded-full bg-canvas">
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

      {/* Achievements — clear shape & text distinction between Locked and Unlocked */}
      <section className="flex flex-col gap-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="text-[20px] font-semibold text-foreground">Achievements</h2>
          <span className="text-[14px] text-muted-foreground tabular-nums">
            {unlockedCount} of {achievements.length} unlocked
          </span>
        </div>
        <div className="grid gap-3 md:grid-cols-2 lg:grid-cols-3">
          {achievements.map((ach) => {
            const pct = ach.target > 0 ? Math.round((ach.current / ach.target) * 100) : 0
            return (
              <div
                key={ach.name}
                className={cn(
                  'flex flex-col justify-between gap-3 rounded-[6px] p-4',
                  ach.unlocked
                    ? 'border border-border border-l-[3px] border-l-solved bg-surface'
                    : 'border border-dashed border-input/70 bg-canvas',
                )}
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex min-w-0 flex-col gap-1">
                    <span
                      className={cn(
                        'text-[16px] font-semibold',
                        ach.unlocked ? 'text-foreground' : 'text-muted-foreground',
                      )}
                    >
                      {ach.name}
                    </span>
                    <span className="text-[14px] text-muted-foreground">{ach.requirement}</span>
                  </div>
                  {ach.unlocked ? (
                    <span className="inline-flex shrink-0 items-center gap-1 rounded-[4px] bg-solved/15 px-2 py-0.5 text-[14px] font-medium text-solved">
                      <CheckIcon className="size-3.5" aria-hidden="true" />
                      Unlocked
                    </span>
                  ) : (
                    <span className="inline-flex shrink-0 items-center gap-1 text-[14px] text-muted-foreground">
                      <LockIcon className="size-3.5" aria-hidden="true" />
                      Locked
                    </span>
                  )}
                </div>

                <div className="flex flex-col gap-1.5">
                  <span className="text-[14px] text-muted-foreground tabular-nums">
                    {ach.progressLabel}
                  </span>
                  <div className="h-[3px] w-full overflow-hidden rounded-full bg-raised">
                    <div
                      className={cn('h-full transition-all duration-300', ach.unlocked ? 'bg-solved' : 'bg-input')}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              </div>
            )
          })}
        </div>
      </section>

      {/* Local browser records (only shown when entries exist, e.g., legacy migrated records) */}
      {sortedRecords.length > 0 && (
        <section className="flex flex-col gap-3 border-t border-border pt-6">
          <h2 className="text-[20px] font-semibold text-foreground">Local records</h2>
          <div className="overflow-x-auto border-b border-border">
            <Table>
              <TableHeader>
                <TableRow className="border-border hover:bg-transparent">
                  <TableHead className="text-[14px] font-medium text-muted-foreground">Name</TableHead>
                  <TableHead className="text-[14px] font-medium text-muted-foreground">Highest tier</TableHead>
                  <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Solved</TableHead>
                  <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Points</TableHead>
                  <TableHead className="text-right text-[14px] font-medium text-muted-foreground">Accuracy</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sortedRecords.map((entry) => (
                  <TableRow key={entry.id} className="border-border">
                    <TableCell className="text-[14px] font-medium text-foreground">{entry.name}</TableCell>
                    <TableCell className="text-[14px] text-muted-foreground">
                      {DIFFICULTY_META[entry.highestDifficulty].label} L{entry.highestLevel}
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
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </section>
      )}
    </div>
  )
}
