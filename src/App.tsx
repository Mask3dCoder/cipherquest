import { lazy, Suspense } from 'react'
import { HashRouter, Navigate, Route, Routes } from 'react-router-dom'
import { Toaster } from '@/components/ui/sonner'
import { TooltipProvider } from '@/components/ui/tooltip'
import { AppShell } from '@/components/layout/AppShell'
import { RouteErrorBoundary } from '@/components/shared/RouteErrorBoundary'
import { AppProvider } from '@/context/AppContext'
import { OverviewPage } from '@/pages/OverviewPage'

const ChallengesPage = lazy(() =>
  import('@/pages/ChallengesPage').then((m) => ({ default: m.ChallengesPage })),
)
const EncryptionLabPage = lazy(() =>
  import('@/pages/EncryptionLabPage').then((m) => ({ default: m.EncryptionLabPage })),
)
const DecryptionLabPage = lazy(() =>
  import('@/pages/DecryptionLabPage').then((m) => ({ default: m.DecryptionLabPage })),
)
const CipherExplorerPage = lazy(() =>
  import('@/pages/CipherExplorerPage').then((m) => ({ default: m.CipherExplorerPage })),
)
const LeaderboardPage = lazy(() =>
  import('@/pages/LeaderboardPage').then((m) => ({ default: m.LeaderboardPage })),
)
const LearningCentrePage = lazy(() =>
  import('@/pages/LearningCentrePage').then((m) => ({ default: m.LearningCentrePage })),
)
const SettingsPage = lazy(() =>
  import('@/pages/SettingsPage').then((m) => ({ default: m.SettingsPage })),
)

function PageFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-[40vh] items-center justify-center text-[14px] text-muted-foreground"
    >
      Loading workspace…
    </div>
  )
}

function withBoundary(node: React.ReactNode) {
  return (
    <RouteErrorBoundary>
      <Suspense fallback={<PageFallback />}>{node}</Suspense>
    </RouteErrorBoundary>
  )
}

export function App() {
  return (
    <AppProvider>
      <TooltipProvider delayDuration={250}>
        <HashRouter>
          <Routes>
            <Route element={<AppShell />}>
              <Route index element={<OverviewPage />} />
              <Route path="challenges" element={withBoundary(<ChallengesPage />)} />
              <Route path="encrypt" element={withBoundary(<EncryptionLabPage />)} />
              <Route path="decrypt" element={withBoundary(<DecryptionLabPage />)} />
              <Route path="explorer" element={withBoundary(<CipherExplorerPage />)} />
              <Route path="progress" element={withBoundary(<LeaderboardPage />)} />
              <Route path="leaderboard" element={withBoundary(<LeaderboardPage />)} />
              <Route path="learn" element={withBoundary(<LearningCentrePage />)} />
              <Route path="settings" element={withBoundary(<SettingsPage />)} />
              <Route path="*" element={<Navigate to="/" replace />} />
            </Route>
          </Routes>
        </HashRouter>
        <Toaster />
      </TooltipProvider>
    </AppProvider>
  )
}

export default App
