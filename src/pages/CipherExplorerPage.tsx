import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertTriangleIcon,
  ArrowRightIcon,
  InfoIcon,
  SearchIcon,
  ShieldCheckIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import { PageHeader } from '@/components/shared/PageHeader'
import { ScrollableTabStrip } from '@/components/shared/ScrollableTabStrip'
import { useApp } from '@/context/AppContext'
import {
  CIPHER_PROFILES,
  type CipherProfile,
  type ExplorerCategory,
} from '@/data/ciphers'
import {
  atbash,
  base64Encode,
  binaryEncode,
  caesarEncrypt,
  columnarTranspositionEncrypt,
  hexEncode,
  morseEncode,
  rot13,
  vigenereEncrypt,
} from '@/lib/crypto'
import { cn } from '@/lib/utils'

const CATEGORIES: Array<'All' | ExplorerCategory> = [
  'All',
  'Modern Encryption',
  'Substitution',
  'Transposition',
  'Encoding',
]

function computeDemoOutput(profile: CipherProfile, text: string, keyVal: string): string {
  if (!text) return ''
  try {
    switch (profile.algorithmId) {
      case 'caesar':
        return caesarEncrypt(text, parseInt(keyVal || '3', 10) || 3)
      case 'vigenere':
        return vigenereEncrypt(text, keyVal || 'KEY')
      case 'atbash':
        return atbash(text)
      case 'rot13':
        return rot13(text)
      case 'transposition': {
        const cols = Math.min(20, Math.max(2, parseInt(keyVal || '3', 10) || 3))
        return columnarTranspositionEncrypt(text, cols)
      }
      case 'base64':
        return base64Encode(text)
      case 'hex':
        return hexEncode(text, true)
      case 'binary':
        return binaryEncode(text, true)
      case 'morse':
        return morseEncode(text)
      default:
        return ''
    }
  } catch (err) {
    return err instanceof Error ? err.message : 'Unable to compute preview'
  }
}

export function CipherExplorerPage() {
  const navigate = useNavigate()
  const { setLabHandoff } = useApp()

  const [category, setCategory] = useState<'All' | ExplorerCategory>('All')
  const [query, setQuery] = useState('')
  const [selectedId, setSelectedId] = useState<string>(CIPHER_PROFILES[0].id)
  const [demoInput, setDemoInput] = useState(CIPHER_PROFILES[0].examplePlain)
  const [demoKey, setDemoKey] = useState(CIPHER_PROFILES[0].exampleKey ?? '')

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase()
    return CIPHER_PROFILES.filter((item) => {
      if (category !== 'All' && item.category !== category) return false
      if (!q) return true
      return (
        item.name.toLowerCase().includes(q) ||
        item.category.toLowerCase().includes(q) ||
        item.summary.toLowerCase().includes(q)
      )
    })
  }, [category, query])

  const active =
    filtered.find((c) => c.id === selectedId) ?? filtered[0] ?? CIPHER_PROFILES[0]

  const selectCipher = (cipher: CipherProfile) => {
    setSelectedId(cipher.id)
    setDemoInput(cipher.examplePlain)
    setDemoKey(cipher.exampleKey ?? '')
  }

  const previewOutput =
    active.algorithmId === 'aes-256-gcm'
      ? null
      : computeDemoOutput(active, demoInput, demoKey)

  const statusText = (status: CipherProfile['securityStatus']) => {
    if (status === 'secure') return 'text-solved'
    if (status === 'encoding') return 'text-signal-cyan'
    return 'text-hint'
  }

  const statusShortLabel = (status: CipherProfile['securityStatus']) => {
    if (status === 'secure') return 'Modern'
    if (status === 'encoding') return 'Encoding'
    return 'Classical'
  }

  const StatusIcon = ({ status, className }: { status: CipherProfile['securityStatus']; className?: string }) => {
    if (status === 'secure') return <ShieldCheckIcon className={cn('size-4 shrink-0 text-solved', className)} aria-hidden="true" />
    if (status === 'encoding') return <InfoIcon className={cn('size-4 shrink-0 text-signal-cyan', className)} aria-hidden="true" />
    return <AlertTriangleIcon className={cn('size-4 shrink-0 text-hint', className)} aria-hidden="true" />
  }

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Cipher Explorer"
        description="Compare live examples, how each method works, real security limits, and formulas."
      />

      {/* Frameless Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-border lg:flex-row lg:items-center">
        <ScrollableTabStrip className="flex-1">
          <div
            role="tablist"
            aria-label="Cipher categories"
            className="flex items-center gap-6"
          >
            {CATEGORIES.map((cat, idx) => {
              const isActive = category === cat
              return (
                <button
                  key={cat}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  tabIndex={isActive ? 0 : -1}
                  onClick={() => setCategory(cat)}
                  onKeyDown={(e) => {
                    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
                      e.preventDefault()
                      const nextIdx =
                        e.key === 'ArrowRight'
                          ? (idx + 1) % CATEGORIES.length
                          : (idx - 1 + CATEGORIES.length) % CATEGORIES.length
                      setCategory(CATEGORIES[nextIdx])
                      const tabs = e.currentTarget.parentElement?.querySelectorAll<HTMLButtonElement>('[role="tab"]')
                      tabs?.[nextIdx]?.focus()
                    }
                  }}
                  className={cn(
                    'relative min-h-11 shrink-0 rounded-t-[6px] pb-3 text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:min-h-10',
                    isActive
                      ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground'
                      : 'text-muted-foreground hover:text-foreground',
                  )}
                >
                  {cat}
                </button>
              )
            })}
          </div>
        </ScrollableTabStrip>

        <div className="relative mb-3 w-full lg:w-64">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter ciphers..."
            aria-label="Filter techniques"
            className="h-9 bg-surface pl-9 text-[14px]"
          />
        </div>
      </div>

      {/* Mobile clearly labelled selector (replaces sideways list) */}
      <div className="flex flex-col gap-2 lg:hidden">
        <Label htmlFor="explorer-mobile-select" className="text-[14px] font-medium text-foreground">
          Choose a cipher or encoding
        </Label>
        {filtered.length === 0 ? (
          <p className="text-[14px] text-muted-foreground">No ciphers match &ldquo;{query}&rdquo;.</p>
        ) : (
          <Select
            value={active.id}
            onValueChange={(id) => {
              const found = filtered.find((c) => c.id === id)
              if (found) selectCipher(found)
            }}
          >
            <SelectTrigger id="explorer-mobile-select" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {filtered.map((cipher) => (
                <SelectItem key={cipher.id} value={cipher.id}>
                  {cipher.name} — {statusShortLabel(cipher.securityStatus)}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        )}
      </div>

      {/* Master-Detail Split Reference */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-[260px_1fr] lg:gap-12">
        {/* Desktop Vertical Navigation List */}
        <aside className="hidden min-w-0 border-r border-border pr-6 lg:block">
          {filtered.length === 0 ? (
            <p className="py-4 text-[14px] text-muted-foreground">
              No ciphers match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="flex flex-col gap-1">
              {filtered.map((cipher) => {
                const isSelected = cipher.id === active.id
                return (
                  <li key={cipher.id}>
                    <button
                      type="button"
                      onClick={() => selectCipher(cipher)}
                      aria-current={isSelected ? 'true' : undefined}
                      className={cn(
                        'flex w-full items-center gap-3 rounded-[6px] px-3 py-2 text-left text-[14px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring',
                        isSelected
                          ? 'bg-raised font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-raised/60 hover:text-foreground',
                      )}
                    >
                      <StatusIcon status={cipher.securityStatus} />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate">{cipher.name}</span>
                        <span className="text-[14px] font-normal text-muted-foreground">
                          {statusShortLabel(cipher.securityStatus)}
                        </span>
                      </span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        {/* Right Editorial Sheet: Live example → How it works → Limits → Formula */}
        <article className="flex min-w-0 flex-col gap-8">
          <header className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[14px]">
              <span className={cn('inline-flex items-center gap-1.5 font-medium', statusText(active.securityStatus))}>
                <StatusIcon status={active.securityStatus} />
                {active.securityLabel}
              </span>
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <span className="text-muted-foreground">{active.category}</span>
              <span className="text-muted-foreground" aria-hidden="true">·</span>
              <span className="text-muted-foreground">{active.era}</span>
            </div>
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground sm:text-[24px]">
              {active.name}
            </h2>
            <p className="max-w-[66ch] text-[16px] leading-[1.6] text-muted-foreground">
              {active.summary}
            </p>
          </header>

          {/* 1. Live example FIRST */}
          <section className="flex flex-col gap-3">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Live example
              </h3>
              <Button
                variant="outline"
                size="sm"
                onClick={() => {
                  setLabHandoff({ algorithm: active.algorithmId, text: active.examplePlain })
                  navigate('/encrypt')
                }}
              >
                Open in Encryption Lab
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>

            {active.algorithmId === 'aes-256-gcm' ? (
              <div className="flex items-start gap-3 border-l-2 border-solved bg-surface px-4 py-3 text-[14px] leading-[1.6] text-muted-foreground">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-solved" aria-hidden="true" />
                <span>
                  AES-256-GCM uses a 256-bit key and a fresh 96-bit random IV (nonce) via Web Crypto. Open the Encryption Lab to run live authenticated encryption (AEAD).
                </span>
              </div>
            ) : (
              <div className="overflow-hidden rounded-[6px] border border-border bg-surface">
                <div className="grid gap-4 border-b border-border p-4 sm:grid-cols-3">
                  <div className={cn('flex flex-col gap-2', active.exampleKeyLabel ? 'sm:col-span-2' : 'sm:col-span-3')}>
                    <Label htmlFor="explorer-demo-input" className="text-[14px] text-muted-foreground">
                      Input
                    </Label>
                    <Input
                      id="explorer-demo-input"
                      value={demoInput}
                      onChange={(e) => setDemoInput(e.target.value)}
                      className="bg-canvas font-mono"
                    />
                  </div>
                  {active.exampleKeyLabel && (
                    <div className="flex flex-col gap-2">
                      <Label htmlFor="explorer-demo-key" className="text-[14px] text-muted-foreground">
                        {active.exampleKeyLabel}
                      </Label>
                      <Input
                        id="explorer-demo-key"
                        value={demoKey}
                        onChange={(e) => setDemoKey(e.target.value)}
                        className="bg-canvas font-mono"
                      />
                    </div>
                  )}
                </div>
                <div className="bg-canvas px-4 py-4">
                  <p className="select-all break-all font-mono text-[16px] text-foreground">
                    {previewOutput || '—'}
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* 2. How it works & key requirements */}
          <section className="flex flex-col gap-4 border-t border-border pt-6">
            <h3 className="text-[20px] font-semibold leading-[1.3] text-foreground">How it works</h3>
            <ol className="flex max-w-[66ch] flex-col gap-3 text-[16px] leading-[1.6] text-foreground">
              {active.howItWorks.map((step, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="text-[14px] leading-6 text-muted-foreground tabular-nums">
                    {idx + 1}.
                  </span>
                  <span>{step}</span>
                </li>
              ))}
            </ol>
            <p className="max-w-[66ch] text-[14px] leading-[1.6] text-muted-foreground">
              <strong className="font-medium text-foreground">Key needed:</strong>{' '}
              {active.keyRequirements}
            </p>
          </section>

          {/* 3. Security limitations */}
          <section className="flex flex-col gap-3 border-t border-border pt-6">
            <h3 className="text-[20px] font-semibold leading-[1.3] text-foreground">Limits</h3>
            <ul className="flex max-w-[66ch] flex-col gap-2 text-[14px] leading-[1.6] text-muted-foreground">
              {active.limitations.map((lim, idx) => (
                <li key={idx} className="flex gap-3">
                  <span className="mt-2.5 size-1.5 shrink-0 rounded-full bg-hint" aria-hidden="true" />
                  <span>{lim}</span>
                </li>
              ))}
            </ul>
          </section>

          {/* 4. Formula LAST */}
          {active.formula && (
            <section className="flex flex-col gap-2 border-t border-border pt-6">
              <h3 className="text-[20px] font-semibold leading-[1.3] text-foreground">Formula</h3>
              <div className="overflow-x-auto border-l-2 border-input bg-surface px-4 py-3 font-mono text-[15px] text-foreground">
                {active.formula}
              </div>
            </section>
          )}
        </article>
      </div>
    </div>
  )
}
