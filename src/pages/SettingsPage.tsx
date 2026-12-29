import { useRef, useState } from 'react'
import {
  AlertTriangleIcon,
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
    toast.success(clean ? `Name saved as "${clean}"` : 'Name cleared')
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

  const solvedCount = state.completedIds.length
  const hintCount = state.hintUsedIds.length
  const activityCount = state.activityLog.length
  const recordCount = state.leaderboard.length

  return (
    <div className="flex max-w-2xl flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Settings"
        description="Manage your name, display preferences, and browser data."
      />

      {/* Profile */}
      <section className="flex flex-col gap-4 border-t border-border pt-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-[20px] font-semibold text-foreground">Profile</h2>
          <p className="text-[14px] text-muted-foreground">
            Shown on your local progress summary. Stored only in this browser.
          </p>
        </div>
        <form onSubmit={handleSaveName} className="flex max-w-md flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex flex-1 flex-col gap-2">
            <Label htmlFor="settings-operator-name" className="text-[14px] text-foreground">
              Your name
            </Label>
            <Input
              id="settings-operator-name"
              value={nameDraft}
              onChange={(e) => setNameDraft(e.target.value)}
              placeholder="Optional"
              maxLength={32}
            />
          </div>
          <Button type="submit" size="default" className="shrink-0">
            Save
          </Button>
        </form>
      </section>

      {/* Display */}
      <section className="flex flex-col gap-6 border-t border-border pt-6">
        <h2 className="text-[20px] font-semibold text-foreground">Display</h2>

        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="pref-reduced-motion" className="text-[16px] font-normal text-foreground">
              Reduced motion
            </Label>
            <span className="text-[14px] text-muted-foreground">
              Swap tape text instantly with no flip, shake, or transitions.
            </span>
          </div>
          <Switch
            id="pref-reduced-motion"
            checked={state.settings.reducedMotion}
            onCheckedChange={(checked) => updateSettings({ reducedMotion: checked })}
          />
        </div>

        <div className="flex items-center justify-between gap-4">
          <div className="flex flex-col gap-1">
            <Label htmlFor="pref-group-spacing" className="text-[16px] font-normal text-foreground">
              Grouped hex & binary output
            </Label>
            <span className="text-[14px] text-muted-foreground">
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
          <div className="flex flex-col gap-1">
            <Label htmlFor="pref-show-meta" className="text-[16px] font-normal text-foreground">
              Byte & character counts
            </Label>
            <span className="text-[14px] text-muted-foreground">
              Show length counts in challenge and lab panels.
            </span>
          </div>
          <Switch
            id="pref-show-meta"
            checked={state.settings.showMetadata}
            onCheckedChange={(checked) => updateSettings({ showMetadata: checked })}
          />
        </div>
      </section>

      {/* Your data */}
      <section className="flex flex-col gap-6 border-t border-border pt-6">
        <div className="flex flex-col gap-1">
          <h2 className="text-[20px] font-semibold text-foreground">Your data</h2>
          <p className="text-[14px] text-muted-foreground">
            Back up or restore everything saved in this browser.
          </p>
        </div>

        {/* Backup & restore (safe actions) */}
        <div className="flex flex-wrap gap-3">
          <Button type="button" variant="outline" size="default" onClick={handleExport}>
            <DownloadIcon data-icon="inline-start" />
            Export backup (JSON)
          </Button>
          <Button
            type="button"
            variant="outline"
            size="default"
            onClick={() => fileInputRef.current?.click()}
          >
            <UploadIcon data-icon="inline-start" />
            Import backup (JSON)
          </Button>
          <input
            ref={fileInputRef}
            type="file"
            accept="application/json"
            onChange={handleImportFile}
            className="sr-only"
          />
        </div>

        {/* Separated destructive actions */}
        <div className="flex flex-col gap-4 border-t border-error/40 pt-6">
          <div className="flex flex-col gap-1">
            <h3 className="inline-flex items-center gap-2 text-[16px] font-semibold text-error">
              <AlertTriangleIcon className="size-4" aria-hidden="true" />
              Erase local data
            </h3>
            <p className="text-[14px] text-muted-foreground">
              These actions permanently remove saved browser data. Export a backup first if you want to keep a copy.
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <Button type="button" variant="outline" size="sm" onClick={handleExport}>
              <DownloadIcon data-icon="inline-start" />
              Export backup first
            </Button>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="outline" size="sm" className="text-error hover:bg-error/10 hover:text-error">
                  <Trash2Icon data-icon="inline-start" />
                  Clear local records
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-popover">
                <AlertDialogHeader>
                  <AlertDialogTitle>Clear local records?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently deletes {recordCount} saved local record row{recordCount === 1 ? '' : 's'}. Your {solvedCount} solved challenge checkmark{solvedCount === 1 ? '' : 's'} and display settings stay untouched.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleExport}>
                    <DownloadIcon data-icon="inline-start" />
                    Export backup first
                  </Button>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      clearLeaderboard()
                      toast.success('Local records cleared')
                    }}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Clear records
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>

            <AlertDialog>
              <AlertDialogTrigger asChild>
                <Button variant="destructive" size="sm">
                  <RotateCcwIcon data-icon="inline-start" />
                  Reset all progress
                </Button>
              </AlertDialogTrigger>
              <AlertDialogContent className="border-border bg-popover">
                <AlertDialogHeader>
                  <AlertDialogTitle>Reset all progress?</AlertDialogTitle>
                  <AlertDialogDescription>
                    This permanently erases {solvedCount} solved challenge{solvedCount === 1 ? '' : 's'}, {hintCount} revealed hint{hintCount === 1 ? '' : 's'}, {activityCount} recent activity entr{activityCount === 1 ? 'y' : 'ies'}, and {recordCount} local record{recordCount === 1 ? '' : 's'}. Your name and display settings are kept.
                  </AlertDialogDescription>
                </AlertDialogHeader>
                <AlertDialogFooter className="flex-wrap gap-2">
                  <Button type="button" variant="outline" size="sm" onClick={handleExport}>
                    <DownloadIcon data-icon="inline-start" />
                    Export backup first
                  </Button>
                  <AlertDialogCancel>Cancel</AlertDialogCancel>
                  <AlertDialogAction
                    onClick={() => {
                      resetAllProgress()
                      toast.success('All progress erased')
                    }}
                    className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                  >
                    Reset everything
                  </AlertDialogAction>
                </AlertDialogFooter>
              </AlertDialogContent>
            </AlertDialog>
          </div>
        </div>
      </section>

      {/* Privacy note */}
      <section className="flex flex-col gap-2 border-t border-border pt-6 text-[14px] leading-[1.6] text-muted-foreground">
        <p className="max-w-[66ch]">
          AES-256-GCM runs locally via the Web Crypto API. Keys are never saved to <code className="font-mono text-[14px] text-foreground">localStorage</code>, sent over a network, or logged. Store important keys in a password manager outside this browser.
        </p>
      </section>
    </div>
  )
}
