import { useRef, useState } from 'react'
import {
  DownloadIcon,
  RotateCcwIcon,
  Trash2Icon,
  UploadIcon,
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
import { Switch } from '@/components/ui/switch'
import { PageHeader } from '@/components/shared/PageHeader'
import { useApp } from '@/context/AppContext'
import { MAX_BACKUP_BYTES } from '@/lib/storage'

export function SettingsPage() {
  const {
    state,
    setOperatorName,
    updateSettings,
    exportProgressJson,
    importProgressJson,
    resetAllProgress,
    clearLeaderboard,
  } = useApp()

  const [nameDraft, setNameDraft] = useState(state.operatorName)
  const fileInputRef = useRef<HTMLInputElement | null>(null)

  const handleSaveName = (event: React.FormEvent) => {
    event.preventDefault()
    const clean = nameDraft.trim()
    setOperatorName(clean)
    toast.success(clean ? `Handle updated to "${clean}"` : 'Handle reset')
  }

  const handleExport = () => {
    const json = exportProgressJson()
    const blob = new Blob([json], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `cipherquest-backup-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
    URL.revokeObjectURL(url)
    toast.success('Backup downloaded')
  }

  const handleImportFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    if (!file) return
    if (file.size > MAX_BACKUP_BYTES) {
      toast.error('Backup file exceeds the 512 KB limit.')
      event.target.value = ''
      return
    }
    const text = await file.text()
    const res = importProgressJson(text)
    if (res.ok) {
      toast.success('Backup imported')
    } else {
      toast.error(res.error ?? 'Failed to import backup')
    }
    event.target.value = ''
  }

  return (
    <div className="flex max-w-2xl flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Settings"
        description="Manage your local handle, display preferences, backups, and privacy notes."
      />

      {/* Operator Identity */}
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[14px] font-medium text-foreground">Operator handle</h2>
          <p className="text-[13px] text-muted-foreground">
            Recorded on local leaderboard entries. Stored only in this browser.
          </p>
        </div>
        <form onSubmit={handleSaveName} className="flex max-w-md flex-col gap-2 sm:flex-row">
          <Input
            id="settings-operator-name"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Anonymous"
            maxLength={32}
            className="h-9 bg-card text-[13px]"
          />
          <Button type="submit" size="sm" className="h-9 shrink-0 px-4">
            Save
          </Button>
        </form>
      </section>

      {/* Display Preferences */}
      <section className="flex flex-col gap-5 border-t border-border pt-6">
        <h2 className="text-[14px] font-medium text-foreground">Interface</h2>

        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="pref-reduced-motion" className="text-[13px] font-normal text-foreground">
              Reduced motion
            </Label>
            <span className="text-[12px] text-muted-foreground">
              Disable route transitions and animations.
            </span>
          </div>
          <Switch
            id="pref-reduced-motion"
            checked={state.settings.reducedMotion}
            onCheckedChange={(checked) => updateSettings({ reducedMotion: checked })}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="pref-group-spacing" className="text-[13px] font-normal text-foreground">
              Grouped hex & binary output
            </Label>
            <span className="text-[12px] text-muted-foreground">
              Separate bytes with spaces in the Encryption Lab.
            </span>
          </div>
          <Switch
            id="pref-group-spacing"
            checked={state.settings.groupSpacing}
            onCheckedChange={(checked) => updateSettings({ groupSpacing: checked })}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-0.5">
            <Label htmlFor="pref-show-meta" className="text-[13px] font-normal text-foreground">
              Byte & character counts
            </Label>
            <span className="text-[12px] text-muted-foreground">
              Show length telemetry in lab and challenge panels.
            </span>
          </div>
          <Switch
            id="pref-show-meta"
            checked={state.settings.showMetadata}
            onCheckedChange={(checked) => updateSettings({ showMetadata: checked })}
          />
        </div>
      </section>

      {/* Local Data */}
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <div className="flex flex-col gap-0.5">
          <h2 className="text-[14px] font-medium text-foreground">Local data</h2>
          <p className="text-[13px] text-muted-foreground">
            Export, restore, or erase challenge progress saved in this browser.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" size="sm" onClick={handleExport}>
            <DownloadIcon data-icon="inline-start" />
            Export JSON
          </Button>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon data-icon="inline-start" />
            Import JSON
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="sr-only"
          />

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-muted-foreground hover:text-destructive">
                <Trash2Icon data-icon="inline-start" />
                Clear leaderboard
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="border-border bg-popover">
              <AlertDialogHeader>
                <AlertDialogTitle>Clear local leaderboard?</AlertDialogTitle>
                <AlertDialogDescription>
                  Removes local ranking rows while keeping your solved challenge checkmarks.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    clearLeaderboard()
                    toast.success('Local leaderboard cleared')
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Clear table
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>

          <AlertDialog>
            <AlertDialogTrigger asChild>
              <Button variant="ghost" size="sm" className="text-destructive hover:bg-destructive/10 hover:text-destructive">
                <RotateCcwIcon data-icon="inline-start" />
                Reset all progress
              </Button>
            </AlertDialogTrigger>
            <AlertDialogContent className="border-border bg-popover">
              <AlertDialogHeader>
                <AlertDialogTitle>Reset all challenge progress?</AlertDialogTitle>
                <AlertDialogDescription>
                  Permanently removes solved challenges, hints, activity logs, and local leaderboard entries in this browser.
                </AlertDialogDescription>
              </AlertDialogHeader>
              <AlertDialogFooter>
                <AlertDialogCancel>Cancel</AlertDialogCancel>
                <AlertDialogAction
                  onClick={() => {
                    resetAllProgress()
                    toast.success('All progress cleared')
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  Reset everything
                </AlertDialogAction>
              </AlertDialogFooter>
            </AlertDialogContent>
          </AlertDialog>
        </div>
      </section>

      {/* Privacy & Scope */}
      <section className="flex flex-col gap-2.5 border-t border-border pt-6 text-[13px] leading-relaxed text-muted-foreground">
        <h2 className="text-[14px] font-medium text-foreground">Security & privacy</h2>
        <p>
          All AES-256-GCM encryption and decryption execute locally via the browser Web Crypto API. Keys are never saved to <code className="font-mono text-[12px] text-foreground">localStorage</code>, sent over a network, or logged to the console.
        </p>
        <p>
          CipherQuest is an educational application — it does not provide accounts, end-to-end encrypted messaging, or synchronized global rankings. Store important encryption keys in a dedicated password manager outside this browser.
        </p>
      </section>
    </div>
  )
}
