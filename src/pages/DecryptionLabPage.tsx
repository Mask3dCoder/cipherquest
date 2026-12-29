import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowLeftIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  ScanSearchIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UnlockIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
import { matchesChallengeCiphertext, shouldChargeLabHint } from '@/lib/labSession'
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
  const [isOutputStale, setIsOutputStale] = useState(false)
  const [verified, setVerified] = useState(false)
  const [keyError, setKeyError] = useState<string | null>(null)
  const [messageError, setMessageError] = useState<string | null>(null)
  const [runError, setRunError] = useState<string | null>(null)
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

  const markStale = () => {
    if (output) setIsOutputStale(true)
  }

  const handleDecrypt = async () => {
    setKeyError(null)
    setMessageError(null)
    setRunError(null)
    setVerified(false)
    setBruteResults(null)

    if (!ciphertext.trim()) {
      setOutput('')
      setIsOutputStale(false)
      setMessageError('Enter ciphertext or an encoded payload to decode.')
      return
    }

    setIsWorking(true)
    try {
      let result = ''
      switch (algorithm) {
        case 'aes-256-gcm':
          if (!aesKey.trim()) {
            setKeyError('Paste the 256-bit Base64 key used to encrypt this message.')
            setIsWorking(false)
            return
          }
          try {
            result = await aesGcmDecrypt(ciphertext, aesKey)
          } catch (err) {
            setOutput('')
            setIsOutputStale(false)
            setRunError(err instanceof Error ? err.message : 'Decryption failed.')
            setIsWorking(false)
            return
          }
          break
        case 'caesar': {
          const shift = Number(caesarShift)
          if (!caesarShift.trim() || !Number.isInteger(shift) || shift < 1 || shift > 25) {
            setKeyError('Enter a whole number between 1 and 25.')
            setIsWorking(false)
            return
          }
          result = caesarDecrypt(ciphertext, shift)
          break
        }
        case 'vigenere':
          try {
            result = vigenereDecrypt(ciphertext, vigenereKey)
          } catch (err) {
            setKeyError(err instanceof Error ? err.message : 'Enter a valid keyword.')
            setIsWorking(false)
            return
          }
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
            setKeyError('Enter a whole number between 2 and 20.')
            setIsWorking(false)
            return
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
      setIsOutputStale(false)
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
      }
    } catch (err) {
      setOutput('')
      setIsOutputStale(false)
      setVerified(false)
      setMessageError(err instanceof Error ? err.message : 'Invalid payload.')
    } finally {
      setIsWorking(false)
    }
  }

  const handleBruteForce = () => {
    setKeyError(null)
    setMessageError(null)
    setRunError(null)
    if (!ciphertext.trim()) {
      setMessageError('Enter Caesar ciphertext first to inspect all 25 shifts.')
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
    setIsOutputStale(false)
    setVerified(false)
    setKeyError(null)
    setMessageError(null)
    setRunError(null)
    setBruteResults(null)
  }

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Decryption Lab"
        description="Decrypt and verify AES-256-GCM messages, reverse classical ciphers, inspect all 25 Caesar shifts, or decode public encodings."
      />

      {activeLabChallenge && (
        <div className="flex flex-wrap items-center justify-between gap-4 border-l-2 border-hint bg-hint/10 px-4 py-3 text-[14px]">
          <div className="flex min-w-0 items-start gap-3">
            <AlertTriangleIcon className="mt-0.5 size-4 shrink-0 text-hint" aria-hidden="true" />
            <div className="flex min-w-0 flex-col gap-1">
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
          </div>
          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={handleBackToChallenge}
            className="shrink-0"
          >
            <ArrowLeftIcon data-icon="inline-start" />
            Back to challenge
          </Button>
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-12 lg:gap-8">
        {/* Left: Guided 1 → 2 → 3 → 4 Steps */}
        <div className="flex min-w-0 flex-col gap-5 lg:col-span-6">
          {/* Step 1: Choose method */}
          <section className="flex flex-col gap-2 border-b border-border pb-4">
            <Label htmlFor="dec-algorithm" className="text-[16px] font-semibold text-foreground">
              1. Choose method
            </Label>
            <AlgorithmSelect
              id="dec-algorithm"
              value={algorithm}
              onValueChange={(next) => {
                setAlgorithm(next)
                setOutput('')
                setIsOutputStale(false)
                setVerified(false)
                setKeyError(null)
                setMessageError(null)
                setRunError(null)
                setBruteResults(null)
              }}
            />
            {meta.group === 'modern' && (
              <p className="inline-flex items-start gap-2 text-[14px] text-solved">
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>Fail-closed AEAD (authenticated encryption) check: wrong keys or altered bytes return no plaintext.</span>
              </p>
            )}
          </section>

          {/* Step 2: Key */}
          <section className="flex flex-col gap-2 border-b border-border pb-4">
            <span className="text-[16px] font-semibold text-foreground">2. Key</span>

            {meta.keyType === 'aes-key' && (
              <div className="flex items-center gap-1.5">
                <Input
                  id="dec-aes-key"
                  type={showKey ? 'text' : 'password'}
                  value={aesKey}
                  onChange={(e) => {
                    setAesKey(e.target.value)
                    setKeyError(null)
                    markStale()
                  }}
                  placeholder="Paste the 256-bit Base64 key"
                  aria-label="256-bit Base64 key"
                  aria-invalid={Boolean(keyError)}
                  aria-describedby={keyError ? 'dec-key-error' : undefined}
                  className="max-w-md flex-1 font-mono"
                  autoComplete="off"
                  spellCheck={false}
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="icon-sm"
                  onClick={() => setShowKey((v) => !v)}
                  aria-label={showKey ? 'Hide key' : 'Show key'}
                >
                  {showKey ? <EyeOffIcon className="size-4" /> : <EyeIcon className="size-4" />}
                </Button>
              </div>
            )}

            {meta.keyType === 'shift' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="dec-caesar-shift" className="text-[14px] text-muted-foreground">
                  Shift (1–25)
                </Label>
                <Input
                  id="dec-caesar-shift"
                  type="number"
                  min={1}
                  max={25}
                  value={caesarShift}
                  aria-invalid={Boolean(keyError)}
                  onChange={(e) => {
                    setCaesarShift(e.target.value)
                    setKeyError(null)
                    markStale()
                  }}
                  placeholder="1–25"
                  className="w-24 font-mono"
                />
                <Button type="button" variant="outline" size="sm" onClick={handleBruteForce}>
                  <ScanSearchIcon data-icon="inline-start" />
                  {willChargeHint ? 'Brute-force 25 shifts (−20%)' : 'Brute-force 25 shifts'}
                </Button>
              </div>
            )}

            {meta.keyType === 'keyword' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="dec-vig-key" className="text-[14px] text-muted-foreground">
                  Keyword
                </Label>
                <Input
                  id="dec-vig-key"
                  value={vigenereKey}
                  aria-invalid={Boolean(keyError)}
                  onChange={(e) => {
                    setVigenereKey(e.target.value)
                    setKeyError(null)
                    markStale()
                  }}
                  placeholder="e.g., KEY"
                  className="w-52 font-mono"
                  spellCheck={false}
                />
              </div>
            )}

            {meta.keyType === 'columns' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="dec-cols" className="text-[14px] text-muted-foreground">
                  Columns (2–20)
                </Label>
                <Input
                  id="dec-cols"
                  type="number"
                  min={2}
                  max={20}
                  value={columns}
                  aria-invalid={Boolean(keyError)}
                  onChange={(e) => {
                    setColumns(e.target.value)
                    setKeyError(null)
                    markStale()
                  }}
                  className="w-24 font-mono"
                />
              </div>
            )}

            {meta.keyType === 'none' && (
              <p className="text-[14px] text-muted-foreground">{meta.keyLabel}</p>
            )}

            {keyError && (
              <p id="dec-key-error" role="alert" className="inline-flex items-start gap-2 text-[14px] text-error">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{keyError}</span>
              </p>
            )}
          </section>

          {/* Step 3: Message */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="dec-ciphertext" className="text-[16px] font-semibold text-foreground">
                3. Message
              </Label>
              {state.settings.showMetadata && (
                <span className="text-[14px] text-muted-foreground tabular-nums">
                  {ciphertext.length} chars · {getUtf8ByteLength(ciphertext)} B
                </span>
              )}
            </div>
            <Textarea
              id="dec-ciphertext"
              value={ciphertext}
              onChange={(e) => {
                setCiphertext(e.target.value)
                setMessageError(null)
                setRunError(null)
                markStale()
              }}
              placeholder={
                algorithm === 'aes-256-gcm'
                  ? 'CQ1.<iv_base64>.<ciphertext_base64>'
                  : 'Paste ciphertext or encoded payload...'
              }
              aria-invalid={Boolean(messageError || runError)}
              aria-describedby={messageError ? 'dec-message-error' : undefined}
              className="min-h-[96px] max-h-[140px] resize-y font-mono text-[15px] lg:min-h-[160px] lg:max-h-none"
              spellCheck={false}
            />
            {messageError && (
              <p id="dec-message-error" role="alert" className="inline-flex items-start gap-2 text-[14px] text-error">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{messageError}</span>
              </p>
            )}
          </section>

          {/* Step 4: Run */}
          <div className="flex flex-col gap-2 pt-1">
            <div className="flex flex-wrap items-center gap-3">
              <span className="text-[16px] font-semibold text-foreground">4.</span>
              <Button onClick={handleDecrypt} disabled={isWorking} aria-busy={isWorking} size="default">
                <UnlockIcon data-icon="inline-start" />
                {isWorking
                  ? 'Verifying...'
                  : willChargeHint
                    ? `${meta.group === 'encoding' ? 'Decode' : 'Decrypt'} (−20%)`
                    : meta.group === 'encoding'
                      ? 'Decode'
                      : 'Decrypt'}
              </Button>
              <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
                <Trash2Icon data-icon="inline-start" />
                Clear
              </Button>
            </div>
            {runError && (
              <p role="alert" className="inline-flex items-start gap-2 border-l-2 border-error pl-3 text-[14px] text-error">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{runError}</span>
              </p>
            )}
          </div>
        </div>

        {/* Right: Output Pane */}
        <section className="flex min-w-0 flex-col gap-3 rounded-[6px] border border-border bg-surface p-4 lg:col-span-6 lg:p-6">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <div className="flex items-center gap-3">
              <h2 className="text-[20px] font-semibold text-foreground">Plaintext</h2>
              {verified && !isOutputStale && (
                <span role="status" aria-live="polite" className="inline-flex items-center gap-1 text-[14px] font-medium text-solved">
                  <CheckIcon className="size-4" aria-hidden="true" />
                  {meta.group === 'modern' ? 'Verified' : 'Decoded'}
                </span>
              )}
              {isOutputStale && (
                <span role="status" aria-live="polite" className="inline-flex items-center gap-1.5 text-[14px] font-medium text-hint">
                  <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
                  Out of date — run again
                </span>
              )}
            </div>
            <CopyButton
              value={output}
              label="Copy"
              toastMessage="Plaintext copied"
              variant="ghost"
              size="sm"
            />
          </div>

          <div className="flex min-h-[120px] flex-1 flex-col justify-between gap-4 lg:min-h-[240px]">
            {output ? (
              <p
                className={cn(
                  'select-all break-words whitespace-pre-wrap font-mono text-[15px] leading-[1.6]',
                  isOutputStale ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {output}
              </p>
            ) : (
              <p className="text-[14px] leading-[1.6] text-muted-foreground">
                Recovered plaintext appears only on success. Failed checks leave this pane empty.
              </p>
            )}

            {output && state.settings.showMetadata && (
              <div className="border-t border-border pt-3 text-[14px] text-muted-foreground tabular-nums">
                {output.length} chars · {getUtf8ByteLength(output)} B
              </div>
            )}
          </div>
        </section>
      </div>

      {/* Caesar Exhaustive Table */}
      {bruteResults && (
        <div className="flex flex-col gap-3 pt-2">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-[20px] font-semibold text-foreground">All 25 Caesar shifts</h2>
            <span className="text-[14px] text-muted-foreground">
              Choose a shift to apply it to the output pane.
            </span>
          </div>
          <div className="max-h-96 overflow-auto border-y border-border">
            <Table>
              <TableHeader>
                <TableRow className="hover:bg-transparent">
                  <TableHead className="w-24 text-[14px]">Shift</TableHead>
                  <TableHead className="text-[14px]">Candidate plaintext</TableHead>
                  <TableHead className="w-24 text-right text-[14px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {bruteResults.map((row) => (
                  <TableRow key={row.shift}>
                    <TableCell className="text-[14px] text-muted-foreground tabular-nums">
                      −{row.shift}
                    </TableCell>
                    <TableCell className="max-w-lg truncate font-mono text-[14px] text-foreground">
                      {row.text}
                    </TableCell>
                    <TableCell className="text-right">
                      <Button
                        variant="ghost"
                        size="sm"
                        onClick={() => {
                          setCaesarShift(String(row.shift))
                          setOutput(row.text)
                          setIsOutputStale(false)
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
    </div>
  )
}
