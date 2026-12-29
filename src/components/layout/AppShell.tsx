import { lazy, Suspense, useEffect, useState } from 'react'
import { NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpenIcon,
  CompassIcon,
  LayoutDashboardIcon,
  LockIcon,
  SearchIcon,
  SettingsIcon,
  ShieldAlertIcon,
  TrophyIcon,
  UnlockIcon,
  UserIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
  SidebarRail,
  SidebarTrigger,
} from '@/components/ui/sidebar'
import { useApp } from '@/context/AppContext'
import { cn } from '@/lib/utils'
import { BrandMark } from './BrandMark'

const CommandPalette = lazy(() =>
  import('./CommandPalette').then((m) => ({ default: m.CommandPalette })),
)

interface NavItem {
  title: string
  path: string
  icon: React.ComponentType<{ className?: string }>
}

const NAV_GROUPS: Array<{ label: string; items: NavItem[] }> = [
  {
    label: 'Workspace',
    items: [
      { title: 'Overview', path: '/', icon: LayoutDashboardIcon },
      { title: 'Challenges', path: '/challenges', icon: ShieldAlertIcon },
      { title: 'Leaderboard', path: '/leaderboard', icon: TrophyIcon },
    ],
  },
  {
    label: 'Cryptography',
    items: [
      { title: 'Encryption Lab', path: '/encrypt', icon: LockIcon },
      { title: 'Decryption Lab', path: '/decrypt', icon: UnlockIcon },
      { title: 'Cipher Explorer', path: '/explorer', icon: CompassIcon },
    ],
  },
  {
    label: 'Reference',
    items: [
      { title: 'Learning Centre', path: '/learn', icon: BookOpenIcon },
      { title: 'Settings', path: '/settings', icon: SettingsIcon },
    ],
  },
]

const ALL_ITEMS = NAV_GROUPS.flatMap((g) => g.items)

export function AppShell() {
  const location = useLocation()
  const { state, setOperatorName } = useApp()
  const [commandOpen, setCommandOpen] = useState(false)
  const [hasOpenedCommand, setHasOpenedCommand] = useState(false)
  const [profileOpen, setProfileOpen] = useState(false)
  const [draftName, setDraftName] = useState(state.operatorName)

  const currentNav =
    ALL_ITEMS.find((item) =>
      item.path === '/' ? location.pathname === '/' : location.pathname.startsWith(item.path),
    ) ?? ALL_ITEMS[0]

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault()
        setHasOpenedCommand(true)
        setCommandOpen((open) => !open)
      }
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [])

  const openCommand = () => {
    setHasOpenedCommand(true)
    setCommandOpen(true)
  }

  const openProfile = () => {
    setDraftName(state.operatorName)
    setProfileOpen(true)
  }

  const saveProfile = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = draftName.trim()
    setOperatorName(clean)
    setProfileOpen(false)
    toast.success(clean ? `Handle updated to "${clean}"` : 'Handle cleared')
  }

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-md focus:bg-primary focus:px-3 focus:py-2 focus:text-[13px] focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="h-12 justify-center border-b border-sidebar-border px-3">
          <NavLink
            to="/"
            className="rounded-md outline-none focus-visible:ring-1 focus-visible:ring-ring"
          >
            <BrandMark />
          </NavLink>
        </SidebarHeader>

        <SidebarContent className="gap-1 py-3">
          {NAV_GROUPS.map((group) => (
            <SidebarGroup key={group.label} className="px-2 py-1.5">
              <SidebarGroupLabel className="px-2 text-[11px] font-medium text-muted-foreground/75">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-0.5">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const isActive =
                      item.path === '/'
                        ? location.pathname === '/'
                        : location.pathname.startsWith(item.path)

                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.title}
                          className={cn(
                            'relative h-8 rounded-md px-2 text-[13px] font-normal transition-colors',
                            isActive
                              ? 'bg-sidebar-accent font-medium text-foreground before:absolute before:inset-y-1.5 before:left-0 before:w-0.5 before:rounded-full before:bg-signal-green'
                              : 'text-sidebar-foreground hover:bg-sidebar-accent/60 hover:text-foreground',
                          )}
                        >
                          <NavLink to={item.path} end={item.path === '/'}>
                            <Icon className={cn('size-4', isActive && 'text-foreground')} />
                            <span className="truncate">{item.title}</span>
                          </NavLink>
                        </SidebarMenuButton>
                      </SidebarMenuItem>
                    )
                  })}
                </SidebarMenu>
              </SidebarGroupContent>
            </SidebarGroup>
          ))}
        </SidebarContent>

        <SidebarFooter className="border-t border-sidebar-border p-2">
          <button
            type="button"
            onClick={openProfile}
            className="flex w-full items-center gap-2.5 rounded-md px-2 py-1.5 text-left transition-colors hover:bg-sidebar-accent/70 focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <div className="flex size-6 shrink-0 items-center justify-center rounded-full bg-muted text-muted-foreground">
              <UserIcon className="size-3.5" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
              <span className="truncate text-[13px] font-medium text-foreground">
                {state.operatorName || 'Set handle'}
              </span>
              <span className="truncate text-[11px] text-muted-foreground">
                Local browser
              </span>
            </div>
          </button>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-background">
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-background/85 px-4 backdrop-blur-md sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="size-7 shrink-0 text-muted-foreground hover:text-foreground" />
            <Separator orientation="vertical" className="h-3.5" />
            <span className="truncate text-[13px] font-medium text-foreground">
              {currentNav.title}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={openCommand}
            aria-label="Open quick jump command palette"
            className="h-7 gap-2 border-border bg-secondary/70 px-2.5 text-[12px] font-normal text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <SearchIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Quick jump</span>
            <kbd className="hidden rounded-sm border border-border bg-background px-1 font-mono text-[10px] text-muted-foreground md:inline">
              Ctrl K
            </kbd>
          </Button>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-4 py-7 outline-none sm:px-6 lg:px-10 lg:py-9"
        >
          <Outlet />
        </main>

        <footer className="mt-auto border-t border-border/70 px-4 py-4 sm:px-6 lg:px-10">
          <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start justify-between gap-2 text-[12px] text-muted-foreground sm:flex-row sm:items-center">
            <span>CipherQuest · Client-side cryptography, stored locally</span>
            <div className="flex items-center gap-5">
              <NavLink to="/learn" className="transition-colors hover:text-foreground">
                Guide
              </NavLink>
              <NavLink to="/explorer" className="transition-colors hover:text-foreground">
                Ciphers
              </NavLink>
              <NavLink to="/settings" className="transition-colors hover:text-foreground">
                Privacy
              </NavLink>
            </div>
          </div>
        </footer>
      </SidebarInset>

      {hasOpenedCommand && (
        <Suspense fallback={null}>
          <CommandPalette open={commandOpen} onOpenChange={setCommandOpen} />
        </Suspense>
      )}

      <Dialog open={profileOpen} onOpenChange={setProfileOpen}>
        <DialogContent className="border-border bg-popover sm:max-w-sm">
          <DialogHeader>
            <DialogTitle className="text-base font-medium">Operator handle</DialogTitle>
            <DialogDescription className="text-[13px]">
              Shown on your local leaderboard entries. Stored only in this browser.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <div className="flex flex-col gap-1.5">
              <Label htmlFor="operator-handle-input" className="text-[13px]">
                Handle
              </Label>
              <Input
                id="operator-handle-input"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="e.g., cipher_analyst"
                maxLength={32}
                autoFocus
              />
            </div>
            <DialogFooter>
              <Button type="button" variant="ghost" size="sm" onClick={() => setProfileOpen(false)}>
                Cancel
              </Button>
              <Button type="submit" size="sm">
                Save
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </SidebarProvider>
  )
}
