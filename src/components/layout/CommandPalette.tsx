import { useNavigate } from 'react-router-dom'
import {
  BookOpenIcon,
  CompassIcon,
  KeyRoundIcon,
  LayoutDashboardIcon,
  LockIcon,
  SettingsIcon,
  ShieldAlertIcon,
  TrophyIcon,
  UnlockIcon,
} from 'lucide-react'
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from '@/components/ui/command'
import { useApp } from '@/context/AppContext'
import { DIFFICULTIES, DIFFICULTY_META } from '@/data/challenges'
import { CIPHER_PROFILES } from '@/data/ciphers'

interface CommandPaletteProps {
  open: boolean
  onOpenChange: (open: boolean) => void
}

const NAV_COMMANDS = [
  { label: 'Overview', path: '/', group: 'Workspace', icon: LayoutDashboardIcon },
  { label: 'Challenges', path: '/challenges', group: 'Workspace', icon: ShieldAlertIcon },
  { label: 'Leaderboard', path: '/leaderboard', group: 'Workspace', icon: TrophyIcon },
  { label: 'Encryption Lab', path: '/encrypt', group: 'Cryptography', icon: LockIcon },
  { label: 'Decryption Lab', path: '/decrypt', group: 'Cryptography', icon: UnlockIcon },
  { label: 'Cipher Explorer', path: '/explorer', group: 'Cryptography', icon: CompassIcon },
  { label: 'Learning Centre', path: '/learn', group: 'Reference', icon: BookOpenIcon },
  { label: 'Settings', path: '/settings', group: 'Reference', icon: SettingsIcon },
]

export function CommandPalette({ open, onOpenChange }: CommandPaletteProps) {
  const navigate = useNavigate()
  const { setActiveDifficulty, setLabHandoff } = useApp()

  const go = (path: string) => {
    onOpenChange(false)
    navigate(path)
  }

  return (
    <CommandDialog
      open={open}
      onOpenChange={onOpenChange}
      title="Quick jump"
      description="Jump to a page, challenge tier, or cryptographic algorithm."
    >
      <Command className="border border-border bg-popover">
        <CommandInput placeholder="Jump to workspace, tier, or cipher..." />
        <CommandList>
          <CommandEmpty>No matching commands found.</CommandEmpty>
          <CommandGroup heading="Pages">
            {NAV_COMMANDS.map((item) => {
              const Icon = item.icon
              return (
                <CommandItem key={item.path} onSelect={() => go(item.path)}>
                  <Icon />
                  <span>{item.label}</span>
                  <CommandShortcut>{item.group}</CommandShortcut>
                </CommandItem>
              )
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Challenge tiers">
            {DIFFICULTIES.map((diff) => {
              const meta = DIFFICULTY_META[diff]
              return (
                <CommandItem
                  key={diff}
                  onSelect={() => {
                    setActiveDifficulty(diff)
                    go('/challenges')
                  }}
                >
                  <ShieldAlertIcon className={meta.accentClass} />
                  <span>{meta.label}</span>
                  <CommandShortcut className="tabular-nums">{meta.count}</CommandShortcut>
                </CommandItem>
              )
            })}
          </CommandGroup>
          <CommandSeparator />
          <CommandGroup heading="Open in Encryption Lab">
            {CIPHER_PROFILES.map((cipher) => (
              <CommandItem
                key={cipher.id}
                onSelect={() => {
                  setLabHandoff({ algorithm: cipher.algorithmId })
                  go('/encrypt')
                }}
              >
                <KeyRoundIcon />
                <span>{cipher.name}</span>
                <CommandShortcut>{cipher.category}</CommandShortcut>
              </CommandItem>
            ))}
          </CommandGroup>
        </CommandList>
      </Command>
    </CommandDialog>
  )
}
