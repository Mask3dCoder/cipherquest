import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  ArrowLeftIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UnlockIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Textarea } from '@/components/ui/textarea'
import { AlgorithmSelect } from '@/components/lab/AlgorithmSelect'
import { CopyButton } from '@/components/shared/CopyButton'
import { PageHeader } from '@/components/shared/PageHeader'
import { useApp } from '@/context/AppContext'
import { DIFFICULTY_META } from '@/data/challenges'
import { matchesChallengeCiphertext, shouldChargeLabHint } from '@/lib/labSession'
import {
  ALGORITHM_MAP,
  aesGcmDecrypt,
  atbash,
  base64Decode,
  binaryDecode,
  caesarBruteForce,
  caesarDecrypt,
  columnarTranspositionDecrypt,
  decimalAsciiDecode,
  getUtf8ByteLength,
  hexDecode,
  morseDecode,
  rot13,
  vigenereDecrypt,
  type AlgorithmId,
  type CaesarCandidate,
} from '@/lib/crypto'
import { cn } from '@/lib/utils'

export function DecryptionLabPage() {
  const navigate = useNavigate()
  const {
    state,
    consumeLabHandoff,
    activeLabChallenge,
    markHintUsed,
    setActiveDifficulty,
    setCurrentLevel,
  } = useApp()

  const [algorithm, setAlgorithm] = useState<AlgorithmId>('aes-256-gcm')
  const [ciphertext, setCiphertext] = useState('')
  const [aesKey, setAesKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [caesarShift, setCaesarShift] = useState('3')
  const [vigenereKey, setVigenereKey] = useState('KEY')
  const [columns, setColumns] = useState('4')
  const [output, setOutput] = useState('')
  const [verified, setVerified] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)
  const [bruteResults, setBruteResults] = useState<CaesarCandidate[] | null>(null)

  useEffect(() => {
    const handoff = consumeLabHandoff()
    if (handoff) {
      if (handoff.algorithm) setAlgorithm(handoff.algorithm)
      if (handoff.text) setCiphertext(handoff.text)
      if (handoff.challengeId) {
        setCaesarShift('')
        setVigenereKey('')
        setColumns('')
      }
      return
    }
    if (activeLabChallenge) {
      setAlgorithm(activeLabChallenge.algorithm)
      setCiphertext(activeLabChallenge.ciphertext)
      setCaesarShift('')
      setVigenereKey('')
      setColumns('')
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const meta = ALGORITHM_MAP[algorithm]
  const isSourceSolved = activeLabChallenge
    ? state.completedIds.includes(activeLabChallenge.id)
    : false
  const isSourceHintUsed = activeLabChallenge
    ? state.hintUsedIds.includes(activeLabChallenge.id)
    : false
  const ciphertextMatchesChallenge = activeLabChallenge
    ? matchesChallengeCiphertext(ciphertext, activeLabChallenge.ciphertext)
    : false
  const willChargeHint = Boolean(
    activeLabChallenge && !isSourceSolved && !isSourceHintUsed && ciphertextMatchesChallenge,
  )

  const handleDecrypt = async () => {
    setError(null)
    setVerified(false)
    setBruteResults(null)

    if (!ciphertext.trim()) {
      setOutput('')
      setError('Enter ciphertext or encoded payload to decode.')
      return
    }

    setIsWorking(true)
    try {
      let result = ''
      switch (algorithm) {
        case 'aes-256-gcm':
          result = await aesGcmDecrypt(ciphertext, aesKey)
          break
        case 'caesar': {
          const shift = Number(caesarShift)
          if (!caesarShift.trim() || !Number.isInteger(shift) || shift < 1 || shift > 25) {
            throw new Error('Caesar shift must be a whole number between 1 and 25.')
          }
          result = caesarDecrypt(ciphertext, shift)
          break
        }
        case 'vigenere':
          result = vigenereDecrypt(ciphertext, vigenereKey)
          break
        case 'rot13':
          result = rot13(ciphertext)
          break
        case 'atbash':
          result = atbash(ciphertext)
          break
        case 'transposition': {
          const cols = Number(columns)
          if (!columns.trim() || !Number.isInteger(cols) || cols < 2 || cols > 20) {
            throw new Error('Column count must be a whole number between 2 and 20.')
          }
          result = columnarTranspositionDecrypt(ciphertext, cols)
          break
        }
        case 'base64':
          result = base64Decode(ciphertext)
          break
        case 'hex':
          result = hexDecode(ciphertext)
          break
        case 'binary':
          result = binaryDecode(ciphertext)
          break
        case 'decimal-ascii':
          result = decimalAsciiDecode(ciphertext)
          break
        case 'morse':
          result = morseDecode(ciphertext)
          break
      }
      setOutput(result)
      setVerified(true)
      const hintCheck = shouldChargeLabHint({
        session: activeLabChallenge,
        inputCiphertext: ciphertext,
        producedOutput: result.length > 0,
        completedIds: state.completedIds,
        hintUsedIds: state.hintUsedIds,
      })
      if (hintCheck.charge && hintCheck.challengeId) {
        markHintUsed(hintCheck.challengeId)
        toast.info('Lab output used — counted as a hint (−20% points)')
      } else {
        toast.success(meta.group === 'encoding' ? 'Decoded' : 'Decryption verified')
      }
    } catch (err) {
      setOutput('')
      setVerified(false)
      setError(err instanceof Error ? err.message : 'Decryption failed.')
    } finally {
      setIsWorking(false)
    }
  }

  const handleBruteForce = () => {
    setError(null)
    if (!ciphertext.trim()) {
      setError('Enter Caesar ciphertext first to inspect all 25 shifts.')
      return
    }
    const candidates = caesarBruteForce(ciphertext)
    setBruteResults(candidates)
    const hintCheck = shouldChargeLabHint({
      session: activeLabChallenge,
      inputCiphertext: ciphertext,
      producedOutput: candidates.length > 0,
      completedIds: state.completedIds,
      hintUsedIds: state.hintUsedIds,
    })
    if (hintCheck.charge && hintCheck.challengeId) {
      markHintUsed(hintCheck.challengeId)
      toast.info('Brute force used — counted as a hint (−20% points)')
    }
  }

  const handleBackToChallenge = () => {
    if (!activeLabChallenge) return
    setActiveDifficulty(activeLabChallenge.difficulty)
    setCurrentLevel(activeLabChallenge.difficulty, activeLabChallenge.level - 1)
    navigate('/challenges')
  }

  const handleClear = () => {
    setCiphertext('')
    setOutput('')
    setVerified(false)
    setError(null)
    setBruteResults(null)
  }

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Decryption Lab"
        description="Decrypt and authenticate AES-256-GCM payloads, reverse classical ciphers, inspect all 25 Caesar shifts, or decode public encodings."
      />

      {activeLabChallenge && (
        <div className="flex flex-wrap items-center justify-between gap-3 border-l-2 border-signal-amber bg-signal-amber/5 px-4 py-3 text-[13px]">
          <div className="flex min-w-0 flex-col gap-0.5">
            <span className="font-medium text-foreground">
              From {DIFFICULTY_META[activeLabChallenge.difficulty].label} Level{' '}
              {activeLabChallenge.level}: {activeLabChallenge.title}
            </span>
            <span className="text-muted-foreground">
              {isSourceSolved
                ? 'Challenge already solved — using the lab will not change your score.'
                : isSourceHintUsed
                  ? 'Hint penalty (−20% points) applied for this challenge.'
                  : 'Decrypting, decoding, or brute-forcing this ciphertext counts as a hint (−20% points, charged once).'}
            </span>
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackToChallenge}
            className="h-8 shrink-0"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to challenge
          </Button>
        </div>
      )}

      {/* Unified Split-Pane Verification Instrument */}
      <div className="overflow-hidden rounded-lg border border-border bg-card">
        {/* Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-secondary/70 px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <AlgorithmSelect
              id="dec-algorithm"
              value={algorithm}
              onValueChange={(next) => {
                setAlgorithm(next)
                setOutput('')
                setVerified(false)
                setError(null)
                setBruteResults(null)
              }}
            />

            {meta.group === 'modern' && (
              <span className="inline-flex items-center gap-1.5 text-[12px] text-signal-green">
                <ShieldCheckIcon className="size-3.5" />
                Fail-closed GCM verification
              </span>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <Button type="button" variant="ghost" size="sm" onClick={handleClear} className="h-8 text-muted-foreground hover:text-foreground">
              <Trash2Icon data-icon="inline-start" />
              Clear
            </Button>
            {willChargeHint && (
              <span className="text-[12px] text-signal-amber" data-testid="decrypt-hint-warning">
                Counts as hint (−20%)
              </span>
            )}
            <Button onClick={handleDecrypt} disabled={isWorking} size="sm" className="h-8 px-4">
              <UnlockIcon data-icon="inline-start" />
              {isWorking ? 'Verifying...' : meta.group === 'encoding' ? 'Decode' : 'Decrypt'}
            </Button>
          </div>
        </div>

        {/* Contextual Key Bar */}
        <div className="flex flex-col gap-2 border-b border-border bg-card/90 px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {meta.keyType === 'aes-key' && (
            <div className="flex flex-1 items-center gap-2 min-w-0">
              <KeyRoundIcon className="size-3.5 shrink-0 text-muted-foreground" />
              <Input
                id="dec-aes-key"
                type={showKey ? 'text' : 'password'}
                value={aesKey}
                onChange={(e) => setAesKey(e.target.value)}
                placeholder="Paste the 256-bit Base64 key"
                aria-label="256-bit Base64 key"
                className="h-8 max-w-md flex-1 bg-background font-mono text-[12px]"
                autoComplete="off"
                spellCheck={false}
              />
              <Button
                type="button"
                variant="ghost"
                size="icon-sm"
                onClick={() => setShowKey((v) => !v)}
                aria-label={showKey ? 'Hide key' : 'Show key'}
                className="text-muted-foreground hover:text-foreground"
              >
                {showKey ? <EyeOffIcon className="size-3.5" /> : <EyeIcon className="size-3.5" />}
              </Button>
            </div>
          )}

          {meta.keyType === 'shift' && (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="dec-caesar-shift" className="text-[12px] text-muted-foreground">
                Shift (1–25)
              </label>
              <Input
                id="dec-caesar-shift"
                type="number"
                min={1}
                max={25}
                value={caesarShift}
                onChange={(e) => setCaesarShift(e.target.value)}
                placeholder="1–25"
                className="h-8 w-20 bg-background font-mono text-[12px]"
              />
              <Button type="button" variant="outline" size="xs" onClick={handleBruteForce} className="h-7">
                <ScanSearchIcon data-icon="inline-start" />
                Brute-force 25 shifts
              </Button>
              {willChargeHint && (
                <span className="text-[12px] text-signal-amber" data-testid="bruteforce-hint-warning">
                  Counts as hint (−20%)
                </span>
              )}
            </div>
          )}

          {meta.keyType === 'keyword' && (
            <div className="flex items-center gap-3">
              <label htmlFor="dec-vig-key" className="text-[12px] text-muted-foreground">
                Keyword
              </label>
              <Input
                id="dec-vig-key"
                value={vigenereKey}
                onChange={(e) => setVigenereKey(e.target.value)}
                placeholder="e.g., KEY"
                className="h-8 w-52 bg-background font-mono text-[12px]"
                spellCheck={false}
              />
            </div>
          )}

          {meta.keyType === 'columns' && (
            <div className="flex items-center gap-3">
              <label htmlFor="dec-cols" className="text-[12px] text-muted-foreground">
                Columns (2–20)
              </label>
              <Input
                id="dec-cols"
                type="number"
                min={2}
                max={20}
                value={columns}
                onChange={(e) => setColumns(e.target.value)}
                className="h-8 w-20 bg-background font-mono text-[12px]"
              />
            </div>
          )}

          {meta.keyType === 'none' && (
            <div className="flex items-center gap-2 text-[12px] text-muted-foreground">
              <KeyRoundIcon className="size-3.5" />
              <span>{meta.keyLabel}</span>
            </div>
          )}
        </div>

        {/* 50 / 50 Split Transformation Panes */}
        <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Left: Ciphertext */}
          <div className="flex min-h-[340px] flex-col bg-card">
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-2 text-[12px] text-muted-foreground">
              <label htmlFor="dec-ciphertext" className="font-medium">
                {meta.group === 'encoding' ? 'Encoded payload' : 'Ciphertext'}
              </label>
              {state.settings.showMetadata && (
                <span className="font-mono text-[11px] tabular-nums">
                  {ciphertext.length} chars · {getUtf8ByteLength(ciphertext)} B
                </span>
              )}
            </div>
            <Textarea
              id="dec-ciphertext"
              value={ciphertext}
              onChange={(e) => setCiphertext(e.target.value)}
              placeholder={
                algorithm === 'aes-256-gcm'
                  ? 'CQ1.<iv_base64>.<ciphertext_base64>'
                  : 'Paste ciphertext or encoded payload...'
              }
              className="flex-1 resize-none rounded-none border-0 bg-transparent p-4 font-mono text-[13px] leading-relaxed shadow-none focus-visible:ring-0"
              spellCheck={false}
            />
          </div>

          {/* Right: Recovered Plaintext */}
          <div className="flex min-h-[340px] flex-col bg-surface-recessed">
            <div className="flex items-center justify-between border-b border-border/60 px-4 py-2 text-[12px]">
              <div className="flex items-center gap-2">
                <span className="font-medium text-muted-foreground">Plaintext</span>
                {verified && !error && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-medium text-signal-green">
                    <CheckIcon className="size-3" />
                    {meta.group === 'modern' ? 'Verified' : 'Decoded'}
                  </span>
                )}
                {error && (
                  <span className="text-[11px] font-medium text-destructive">
                    {algorithm === 'aes-256-gcm' ? 'Authentication failed' : 'Invalid input'}
                  </span>
                )}
              </div>
              <CopyButton
                value={output}
                label="Copy"
                toastMessage="Plaintext copied"
                variant="ghost"
                size="xs"
              />
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-4">
              {error ? (
                <div role="alert" className="border-l-2 border-destructive pl-3 text-[13px] leading-relaxed text-destructive">
                  {error}
                </div>
              ) : output ? (
                <p className={cn('select-all break-words whitespace-pre-wrap font-mono text-[13px] leading-relaxed text-foreground')}>
                  {output}
                </p>
              ) : (
                <p className="font-mono text-[12px] text-muted-foreground/60">
                  Recovered plaintext appears only on success. Failed checks clear this pane.
                </p>
              )}

              {output && state.settings.showMetadata && (
                <div className="border-t border-border/70 pt-3 font-mono text-[11px] text-muted-foreground tabular-nums">
                  {output.length} chars · {getUtf8ByteLength(output)} B
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      {/* Caesar Exhaustive Table */}
      {bruteResults && (
        <div className="flex flex-col gap-3 pt-2">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="text-sm font-medium text-foreground">All 25 Caesar shifts</h2>
            <span className="text-[12px] text-muted-foreground">
              Click a shift to apply it to the output pane.
            </span>
          </div>
          <div className="max-h-96 overflow-auto border-y border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-20 text-[12px]">Shift</TableHead>
                  <TableHead className="text-[12px]">Candidate plaintext</TableHead>
                  <TableHead className="w-20 text-right text-[12px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {bruteResults.map((row) => (
                  <TableRow key={row.shift}>
                    <TableCell className="font-mono text-[12px] text-muted-foreground tabular-nums">
                      −{row.shift}
                    </TableCell>
                    <TableCell className="max-w-lg truncate font-mono text-[12px] text-foreground">
                      {row.text}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="xs"
                        onClick={() => {
                          setCaesarShift(String(row.shift))
                          setOutput(row.text)
                          setVerified(true)
                          toast.success(`Applied shift −${row.shift}`)
                        }}
                      >
                        Apply
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
      )}

      <p className="text-[12px] text-muted-foreground">
        {meta.group === 'modern'
          ? 'If a single character of the key, IV, or ciphertext is altered, Web Crypto rejects the entire message with zero partial output.'
          : 'Classical ciphers and encodings carry no integrity tag — any key produces output even if incorrect.'}
      </p>
    </div>
  )
}
