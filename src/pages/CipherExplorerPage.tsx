import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowRightIcon,
  SearchIcon,
  ShieldCheckIcon,
} from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { PageHeader } from '@/components/shared/PageHeader'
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

  const statusDot = (status: CipherProfile['securityStatus']) => {
    if (status === 'secure') return 'bg-signal-green'
    if (status === 'encoding') return 'bg-signal-cyan'
    return 'bg-signal-amber'
  }

  const statusText = (status: CipherProfile['securityStatus']) => {
    if (status === 'secure') return 'text-signal-green'
    if (status === 'encoding') return 'text-signal-cyan'
    return 'text-signal-amber'
  }

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Cipher Explorer"
        description="Technical reference covering mechanics, key requirements, and real-world security limits."
      />

      {/* Frameless Filter & Search Bar */}
      <div className="flex flex-col justify-between gap-3 border-b border-border lg:flex-row lg:items-center">
        <div
          role="tablist"
          aria-label="Cipher categories"
          className="flex items-center gap-5 overflow-x-auto"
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
                  'relative min-h-9 shrink-0 pb-3 text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring rounded-t-sm',
                  isActive
                    ? 'font-medium text-foreground after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-foreground'
                    : 'text-muted-foreground hover:text-foreground',
                )}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div className="relative mb-2.5 w-full lg:w-64">
          <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Filter ciphers..."
            aria-label="Filter techniques"
            className="h-8 bg-card pl-8 text-[12px]"
          />
        </div>
      </div>

      {/* Master-Detail Split Reference */}
      <div className="grid min-w-0 gap-8 lg:grid-cols-[240px_1fr] lg:gap-12">
        {/* Left Navigation List — borderless clean rows */}
        <aside className="min-w-0 lg:border-r lg:border-border lg:pr-6">
          {filtered.length === 0 ? (
            <p className="py-4 text-[13px] text-muted-foreground">
              No ciphers match &ldquo;{query}&rdquo;.
            </p>
          ) : (
            <ul className="flex gap-1 overflow-x-auto pb-2 lg:flex-col lg:gap-0.5 lg:overflow-visible lg:pb-0">
              {filtered.map((cipher) => {
                const isSelected = cipher.id === active.id
                return (
                  <li key={cipher.id} className="shrink-0">
                    <button
                      type="button"
                      onClick={() => selectCipher(cipher)}
                      className={cn(
                        'flex w-full items-center gap-2.5 rounded-md px-2.5 py-2 text-left text-[13px] transition-colors focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring',
                        isSelected
                          ? 'bg-muted font-medium text-foreground'
                          : 'text-muted-foreground hover:bg-muted/50 hover:text-foreground',
                      )}
                    >
                      <span className={cn('size-1.5 shrink-0 rounded-full', statusDot(cipher.securityStatus))} />
                      <span className="truncate">{cipher.name}</span>
                    </button>
                  </li>
                )
              })}
            </ul>
          )}
        </aside>

        {/* Right Editorial Specification Sheet */}
        <article className="flex min-w-0 flex-col gap-7">
          <header className="flex flex-col gap-2.5">
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12px]">
              <span className={cn('font-medium', statusText(active.securityStatus))}>
                {active.securityLabel}
              </span>
              <span className="text-border">·</span>
              <span className="text-muted-foreground">{active.category}</span>
              <span className="text-border">·</span>
              <span className="text-muted-foreground">{active.era}</span>
            </div>
            <h2 className="text-2xl font-medium tracking-[-0.025em] text-foreground">
              {active.name}
            </h2>
            <p className="max-w-[65ch] text-[14px] leading-relaxed text-muted-foreground">
              {active.summary}
            </p>
          </header>

          {active.formula && (
            <div className="overflow-x-auto border-l-2 border-foreground/30 bg-surface-recessed px-4 py-3 font-mono text-[13px] text-foreground">
              {active.formula}
            </div>
          )}

          <div className="grid gap-8 border-t border-border pt-6 md:grid-cols-2">
            <section className="flex flex-col gap-3">
              <h3 className="text-[12px] font-medium text-muted-foreground">How it works</h3>
              <ol className="flex flex-col gap-2.5 text-[13px] leading-relaxed text-foreground/90">
                {active.howItWorks.map((step, idx) => (
                  <li key={idx} className="flex gap-3">
                    <span className="font-mono text-[11px] leading-5 text-muted-foreground tabular-nums">
                      {idx + 1}.
                    </span>
                    <span>{step}</span>
                  </li>
                ))}
              </ol>
            </section>

            <section className="flex flex-col gap-5">
              <div className="flex flex-col gap-1.5">
                <h3 className="text-[12px] font-medium text-muted-foreground">Key requirements</h3>
                <p className="text-[13px] leading-relaxed text-foreground/90">
                  {active.keyRequirements}
                </p>
              </div>
              <div className="flex flex-col gap-1.5">
                <h3 className="text-[12px] font-medium text-muted-foreground">Security limitations</h3>
                <ul className="flex flex-col gap-1.5 text-[13px] leading-relaxed text-muted-foreground">
                  {active.limitations.map((lim, idx) => (
                    <li key={idx} className="flex gap-2.5">
                      <span className="mt-2 size-1 shrink-0 rounded-full bg-muted-foreground/60" />
                      <span>{lim}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          {/* Compact Embedded Live Try-It */}
          <section className="flex flex-col gap-4 border-t border-border pt-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h3 className="text-[13px] font-medium text-foreground">Try it live</h3>
              <Button
                variant="outline"
                size="xs"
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
              <div className="flex items-start gap-2.5 rounded-md border border-border bg-surface-recessed px-4 py-3 text-[13px] text-muted-foreground">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0 text-signal-green" />
                <span>
                  AES-256-GCM uses a 256-bit key and fresh 96-bit CSPRNG nonce via Web Crypto. Open the Encryption Lab to run live authenticated encryption.
                </span>
              </div>
            ) : (
              <div className="overflow-hidden rounded-lg border border-border bg-card">
                <div className="grid gap-3 border-b border-border p-3.5 sm:grid-cols-3">
                  <div className={cn('flex flex-col gap-1', active.exampleKeyLabel ? 'sm:col-span-2' : 'sm:col-span-3')}>
                    <Label htmlFor="explorer-demo-input" className="text-[11px] text-muted-foreground">
                      Input
                    </Label>
                    <Input
                      id="explorer-demo-input"
                      value={demoInput}
                      onChange={(e) => setDemoInput(e.target.value)}
                      className="h-8 bg-background font-mono text-[12px]"
                    />
                  </div>
                  {active.exampleKeyLabel && (
                    <div className="flex flex-col gap-1">
                      <Label htmlFor="explorer-demo-key" className="text-[11px] text-muted-foreground">
                        {active.exampleKeyLabel}
                      </Label>
                      <Input
                        id="explorer-demo-key"
                        value={demoKey}
                        onChange={(e) => setDemoKey(e.target.value)}
                        className="h-8 bg-background font-mono text-[12px]"
                      />
                    </div>
                  )}
                </div>
                <div className="bg-surface-recessed px-4 py-3">
                  <p className="select-all break-all font-mono text-[13px] text-foreground">
                    {previewOutput || '—'}
                  </p>
                </div>
              </div>
            )}
          </section>
        </article>
      </div>
    </div>
  )
}
