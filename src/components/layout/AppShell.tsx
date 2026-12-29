import { lazy, Suspense, useEffect, useRef, useState } from 'react'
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
      { title: 'Progress', path: '/progress', icon: TrophyIcon },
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
  const prevPathRef = useRef(location.pathname)

  const isNavItemActive = (path: string) => {
    if (path === '/') return location.pathname === '/'
    if (path === '/progress') {
      return location.pathname.startsWith('/progress') || location.pathname.startsWith('/leaderboard')
    }
    return location.pathname.startsWith(path)
  }

  const currentNav =
    ALL_ITEMS.find((item) => isNavItemActive(item.path)) ?? ALL_ITEMS[0]

  useEffect(() => {
    document.title =
      location.pathname === '/' ? 'CipherQuest' : `${currentNav.title} — CipherQuest`
  }, [location.pathname, currentNav.title])

  useEffect(() => {
    if (prevPathRef.current === location.pathname) return
    prevPathRef.current = location.pathname
    const main = document.getElementById('main-content')
    if (!main) return

    const focusHeading = () => {
      const heading = main.querySelector<HTMLElement>('h1')
      if (heading) {
        heading.focus({ preventScroll: false })
        return true
      }
      return false
    }

    if (focusHeading()) return

    const observer = new MutationObserver(() => {
      if (focusHeading()) observer.disconnect()
    })
    observer.observe(main, { childList: true, subtree: true })
    const timer = window.setTimeout(() => observer.disconnect(), 2000)
    return () => {
      observer.disconnect()
      window.clearTimeout(timer)
    }
  }, [location.pathname])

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
    toast.success(clean ? `Name saved as "${clean}"` : 'Name cleared')
  }

  return (
    <SidebarProvider>
      <a
        href="#main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:top-2 focus:left-2 focus:z-50 focus:rounded-[6px] focus:bg-primary focus:px-4 focus:py-2 focus:text-[14px] focus:font-medium focus:text-primary-foreground"
      >
        Skip to main content
      </a>

      <Sidebar collapsible="icon" className="border-r border-sidebar-border">
        <SidebarHeader className="h-12 justify-center border-b border-sidebar-border px-3">
          <NavLink
            to="/"
            className="rounded-[6px] outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <BrandMark />
          </NavLink>
        </SidebarHeader>

        <SidebarContent className="gap-2 py-3">
          {NAV_GROUPS.map((group) => (
            <SidebarGroup key={group.label} className="px-2 py-1">
              <SidebarGroupLabel className="px-2 text-[14px] font-medium text-muted-foreground">
                {group.label}
              </SidebarGroupLabel>
              <SidebarGroupContent>
                <SidebarMenu className="gap-1">
                  {group.items.map((item) => {
                    const Icon = item.icon
                    const isActive = isNavItemActive(item.path)

                    return (
                      <SidebarMenuItem key={item.path}>
                        <SidebarMenuButton
                          asChild
                          isActive={isActive}
                          tooltip={item.title}
                          className={cn(
                            'relative h-10 rounded-[6px] px-3 text-[14px] font-normal transition-colors focus-visible:ring-2 focus-visible:ring-ring',
                            isActive
                              ? 'bg-raised font-medium text-foreground before:absolute before:inset-y-2 before:left-0 before:w-0.5 before:rounded-full before:bg-solved'
                              : 'text-sidebar-foreground hover:bg-raised/60 hover:text-foreground',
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
            className="flex w-full items-center gap-3 rounded-[6px] px-2 py-2 text-left transition-colors hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring group-data-[collapsible=icon]:justify-center group-data-[collapsible=icon]:px-0"
          >
            <div className="flex size-8 shrink-0 items-center justify-center rounded-full bg-raised text-foreground">
              <UserIcon className="size-4" />
            </div>
            <div className="flex min-w-0 flex-1 flex-col group-data-[collapsible=icon]:hidden">
              <span className="truncate text-[14px] font-medium text-foreground">
                {state.operatorName || 'Your name'}
              </span>
              <span className="truncate text-[14px] text-muted-foreground">
                Local browser
              </span>
            </div>
          </button>
        </SidebarFooter>
        <SidebarRail />
      </Sidebar>

      <SidebarInset className="min-w-0 bg-canvas">
        <header className="sticky top-0 z-20 flex h-12 shrink-0 items-center justify-between gap-3 border-b border-border bg-canvas/95 px-2 backdrop-blur-sm sm:px-6">
          <div className="flex min-w-0 items-center gap-2">
            <SidebarTrigger className="size-11 shrink-0 text-muted-foreground hover:text-foreground sm:size-9" />
            <Separator orientation="vertical" className="h-4" />
            <span className="truncate text-[14px] font-medium text-foreground">
              {currentNav.title}
            </span>
          </div>

          <Button
            variant="outline"
            size="sm"
            onClick={openCommand}
            aria-label="Open quick jump command palette"
            className="min-h-11 min-w-11 gap-2 px-3 text-[14px] font-normal text-muted-foreground hover:text-foreground sm:min-h-9 sm:min-w-0"
          >
            <SearchIcon data-icon="inline-start" />
            <span className="hidden sm:inline">Quick jump</span>
            <kbd className="hidden rounded-[4px] border border-border bg-canvas px-1.5 text-[14px] text-muted-foreground md:inline">
              Ctrl K
            </kbd>
          </Button>
        </header>

        <main
          id="main-content"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col px-4 py-3 outline-none sm:px-6 sm:py-6 lg:px-8 lg:py-8"
        >
          <Outlet />
        </main>

        <footer className="mt-auto border-t border-border px-4 py-3 sm:px-6 sm:py-4 lg:px-8">
          <div className="mx-auto flex w-full max-w-[1240px] flex-col items-start justify-between gap-1 text-[14px] text-muted-foreground sm:flex-row sm:items-center sm:gap-2">
            <span>CipherQuest · Client-side cryptography, stored locally</span>
            <div className="flex items-center gap-6">
              <NavLink to="/learn" className="inline-flex min-h-11 items-center rounded-[4px] transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0">
                Guide
              </NavLink>
              <NavLink to="/explorer" className="inline-flex min-h-11 items-center rounded-[4px] transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0">
                Ciphers
              </NavLink>
              <NavLink to="/settings" className="inline-flex min-h-11 items-center rounded-[4px] transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-0">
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
            <DialogTitle className="text-[20px] font-semibold">Your name</DialogTitle>
            <DialogDescription className="text-[14px]">
              Shown on your local progress summary. Stored only in this browser.
            </DialogDescription>
          </DialogHeader>
          <form onSubmit={saveProfile} className="flex flex-col gap-4">
            <div className="flex flex-col gap-2">
              <Label htmlFor="operator-handle-input" className="text-[14px]">
                Name (optional)
              </Label>
              <Input
                id="operator-handle-input"
                value={draftName}
                onChange={(e) => setDraftName(e.target.value)}
                placeholder="Your name"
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
