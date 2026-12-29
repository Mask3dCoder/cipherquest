import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  EyeIcon,
  EyeOffIcon,
  KeyRoundIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UnlockIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Textarea } from '@/components/ui/textarea'
import { AlgorithmSelect } from '@/components/lab/AlgorithmSelect'
import { CopyButton } from '@/components/shared/CopyButton'
import { PageHeader } from '@/components/shared/PageHeader'
import { useApp } from '@/context/AppContext'
import {
  ALGORITHM_MAP,
  aesGcmEncrypt,
  atbash,
  base64Encode,
  binaryEncode,
  caesarEncrypt,
  columnarTranspositionEncrypt,
  decimalAsciiEncode,
  generateAes256Key,
  getUtf8ByteLength,
  hexEncode,
  morseEncode,
  rot13,
  vigenereEncrypt,
  type AesEncryptResult,
  type AlgorithmId,
} from '@/lib/crypto'
import { cn } from '@/lib/utils'

export function EncryptionLabPage() {
  const navigate = useNavigate()
  const { state, consumeLabHandoff, setLabHandoff } = useApp()

  const [algorithm, setAlgorithm] = useState<AlgorithmId>('aes-256-gcm')
  const [plaintext, setPlaintext] = useState('')
  const [aesKey, setAesKey] = useState('')
  const [showKey, setShowKey] = useState(false)
  const [caesarShift, setCaesarShift] = useState('3')
  const [vigenereKey, setVigenereKey] = useState('KEY')
  const [columns, setColumns] = useState('4')
  const [output, setOutput] = useState('')
  const [aesMeta, setAesMeta] = useState<AesEncryptResult | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)

  useEffect(() => {
    const handoff = consumeLabHandoff()
    if (handoff?.algorithm) setAlgorithm(handoff.algorithm)
    if (handoff?.text) setPlaintext(handoff.text)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const meta = ALGORITHM_MAP[algorithm]

  const handleGenerateKey = async () => {
    try {
      const key = await generateAes256Key()
      setAesKey(key)
      setShowKey(true)
      setError(null)
      toast.success('256-bit key generated locally')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate key.')
    }
  }

  const handleEncrypt = async () => {
    setError(null)
    setAesMeta(null)

    if (!plaintext) {
      setError('Enter plaintext to transform.')
      return
    }

    setIsWorking(true)
    try {
      let result = ''
      switch (algorithm) {
        case 'aes-256-gcm': {
          const enc = await aesGcmEncrypt(plaintext, aesKey)
          result = enc.payload
          setAesMeta(enc)
          break
        }
        case 'caesar': {
          const shift = Number(caesarShift)
          if (!caesarShift.trim() || !Number.isInteger(shift) || shift < 1 || shift > 25) {
            throw new Error('Caesar shift must be a whole number between 1 and 25.')
          }
          result = caesarEncrypt(plaintext, shift)
          break
        }
        case 'vigenere':
          result = vigenereEncrypt(plaintext, vigenereKey)
          break
        case 'rot13':
          result = rot13(plaintext)
          break
        case 'atbash':
          result = atbash(plaintext)
          break
        case 'transposition': {
          const cols = Number(columns)
          if (!columns.trim() || !Number.isInteger(cols) || cols < 2 || cols > 20) {
            throw new Error('Column count must be a whole number between 2 and 20.')
          }
          result = columnarTranspositionEncrypt(plaintext, cols)
          break
        }
        case 'base64':
          result = base64Encode(plaintext)
          break
        case 'hex':
          result = hexEncode(plaintext, state.settings.groupSpacing)
          break
        case 'binary':
          result = binaryEncode(plaintext, state.settings.groupSpacing)
          break
        case 'decimal-ascii':
          result = decimalAsciiEncode(plaintext)
          break
        case 'morse':
          result = morseEncode(plaintext)
          break
      }
      setOutput(result)
      toast.success(`${meta.shortName} complete`)
    } catch (err) {
      setOutput('')
      setError(err instanceof Error ? err.message : 'Encryption failed.')
    } finally {
      setIsWorking(false)
    }
  }

  const handleClear = () => {
    setPlaintext('')
    setOutput('')
    setAesMeta(null)
    setError(null)
  }

  const handleSendToDecrypt = () => {
    if (!output) return
    setLabHandoff({ algorithm, text: output })
    if (algorithm === 'aes-256-gcm') {
      toast.info('Payload transferred — paste your key manually in Decryption Lab.')
    }
    navigate('/decrypt')
  }

  const postureLabel =
    meta.group === 'modern'
      ? 'Authenticated AEAD'
      : meta.group === 'encoding'
        ? 'Encoding · Not encryption'
        : 'Classical · Educational'

  return (
    <div className="flex flex-col gap-6 animate-cq-enter">
      <PageHeader
        title="Encryption Lab"
        description="Run authenticated AES-256-GCM encryption via Web Crypto API or transform text with classical ciphers and encodings. Keys never leave this tab."
      />

      {/* Unified Split-Pane Cryptographic Instrument */}
      <div className="overflow-hidden rounded-[6px] border border-border bg-surface">
        {/* Control Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border bg-surface px-4 py-3">
          <div className="flex flex-wrap items-center gap-3">
            <AlgorithmSelect
              id="enc-algorithm"
              value={algorithm}
              onValueChange={(next) => {
                setAlgorithm(next)
                setOutput('')
                setAesMeta(null)
                setError(null)
              }}
            />

            <span
              className={cn(
                'inline-flex items-center gap-1.5 text-[14px]',
                meta.group === 'modern' ? 'text-solved' : 'text-hint',
              )}
            >
              {meta.group === 'modern' ? (
                <ShieldCheckIcon className="size-4" aria-hidden="true" />
              ) : (
                <AlertTriangleIcon className="size-4" aria-hidden="true" />
              )}
              {postureLabel}
            </span>
          </div>

          <div className="flex items-center gap-3">
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              <Trash2Icon data-icon="inline-start" />
              Clear
            </Button>
            <Button onClick={handleEncrypt} disabled={isWorking} aria-busy={isWorking} size="default">
              <LockIcon data-icon="inline-start" />
              {isWorking ? 'Processing...' : meta.group === 'encoding' ? 'Encode' : 'Encrypt'}
            </Button>
          </div>
        </div>

        {/* Contextual Key Bar */}
        <div className="flex flex-col gap-3 border-b border-border bg-surface px-4 py-3 sm:flex-row sm:items-center sm:justify-between">
          {meta.keyType === 'aes-key' && (
            <>
              <div className="flex min-w-0 flex-1 items-center gap-2">
                <KeyRoundIcon className="size-4 shrink-0 text-muted-foreground" aria-hidden="true" />
                <Input
                  id="enc-aes-key"
                  type={showKey ? 'text' : 'password'}
                  value={aesKey}
                  onChange={(e) => setAesKey(e.target.value)}
                  placeholder="256-bit Base64 key (generate or paste)"
                  aria-label="256-bit Base64 key"
                  className="max-w-md flex-1 bg-canvas font-mono"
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
              <div className="flex shrink-0 flex-wrap items-center gap-2">
                <Button type="button" variant="outline" size="sm" onClick={handleGenerateKey}>
                  <RefreshCwIcon data-icon="inline-start" />
                  Generate Key
                </Button>
                <CopyButton
                  value={aesKey}
                  label="Copy Key"
                  toastMessage="AES-256 key copied — store securely"
                  variant="ghost"
                  size="sm"
                />
              </div>
            </>
          )}

          {meta.keyType === 'shift' && (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="enc-caesar-shift" className="text-[14px] text-muted-foreground">
                Shift (1–25)
              </label>
              <Input
                id="enc-caesar-shift"
                type="number"
                min={1}
                max={25}
                value={caesarShift}
                onChange={(e) => setCaesarShift(e.target.value)}
                className="h-9 w-24 bg-canvas font-mono"
              />
            </div>
          )}

          {meta.keyType === 'keyword' && (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="enc-vig-key" className="text-[14px] text-muted-foreground">
                Keyword
              </label>
              <Input
                id="enc-vig-key"
                value={vigenereKey}
                onChange={(e) => setVigenereKey(e.target.value)}
                placeholder="e.g., SECRET"
                className="h-9 w-52 bg-canvas font-mono"
                spellCheck={false}
              />
            </div>
          )}

          {meta.keyType === 'columns' && (
            <div className="flex flex-wrap items-center gap-3">
              <label htmlFor="enc-cols" className="text-[14px] text-muted-foreground">
                Columns (2–20)
              </label>
              <Input
                id="enc-cols"
                type="number"
                min={2}
                max={20}
                value={columns}
                onChange={(e) => setColumns(e.target.value)}
                className="h-9 w-24 bg-canvas font-mono"
              />
            </div>
          )}

          {meta.keyType === 'none' && (
            <div className="flex items-center gap-2 text-[14px] text-muted-foreground">
              <KeyRoundIcon className="size-4" aria-hidden="true" />
              <span>{meta.keyLabel}</span>
            </div>
          )}
        </div>

        {/* 50 / 50 Split Transformation Panes */}
        <div className="grid divide-y divide-border lg:grid-cols-2 lg:divide-x lg:divide-y-0">
          {/* Left: Plaintext */}
          <div className="flex min-h-[260px] flex-col bg-surface lg:min-h-[320px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-[14px] text-muted-foreground">
              <label htmlFor="enc-plaintext" className="font-medium">
                Plaintext
              </label>
              {state.settings.showMetadata && (
                <span className="tabular-nums">
                  {plaintext.length} chars · {getUtf8ByteLength(plaintext)} B
                </span>
              )}
            </div>
            <Textarea
              id="enc-plaintext"
              value={plaintext}
              onChange={(e) => setPlaintext(e.target.value)}
              placeholder="Enter plaintext to encrypt or encode..."
              aria-invalid={Boolean(error)}
              className="flex-1 resize-none rounded-none border-0 bg-transparent p-4 font-mono text-[15px] leading-[1.6] shadow-none hover:border-transparent focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring focus-visible:ring-offset-0"
            />
          </div>

          {/* Right: Ciphertext / Output */}
          <div className="flex min-h-[260px] flex-col bg-canvas lg:min-h-[320px]">
            <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border px-4 py-2 text-[14px] text-muted-foreground">
              <span className="font-medium">
                {meta.group === 'encoding' ? 'Encoded output' : 'Ciphertext'}
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <CopyButton
                  value={output}
                  label="Copy"
                  toastMessage="Output copied"
                  variant="ghost"
                  size="sm"
                />
                <Button
                  type="button"
                  variant="ghost"
                  size="sm"
                  disabled={!output}
                  aria-describedby={!output ? 'verify-disabled-note' : undefined}
                  onClick={handleSendToDecrypt}
                >
                  <UnlockIcon data-icon="inline-start" />
                  Verify in Decryption Lab
                </Button>
              </div>
            </div>

            <div className="flex flex-1 flex-col justify-between gap-4 p-4">
              {error ? (
                <div role="alert" className="flex items-start gap-2 border-l-2 border-error pl-4 text-[14px] text-error">
                  <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                  <span>{error}</span>
                </div>
              ) : output ? (
                <p className="select-all break-all whitespace-pre-wrap font-mono text-[15px] leading-[1.6] text-foreground">
                  {output}
                </p>
              ) : (
                <p id="verify-disabled-note" className="text-[14px] leading-[1.6] text-muted-foreground">
                  Output appears here after running {meta.group === 'encoding' ? 'encode' : 'encrypt'}. Copy and verification enable once output exists.
                </p>
              )}

              <div className="flex flex-col gap-2">
                {aesMeta && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 border-t border-border pt-3 text-[14px] text-muted-foreground tabular-nums">
                    <span>Format <span className="font-mono text-foreground">CQ1</span></span>
                    <span>IV <span className="text-foreground">{aesMeta.ivBits}-bit</span></span>
                    <span>Tag <span className="text-foreground">{aesMeta.tagBits}-bit GCM</span></span>
                    <span>
                      {aesMeta.plaintextBytes} B <ArrowRightIcon className="mx-0.5 inline size-4" aria-hidden="true" /> {aesMeta.ciphertextBytes} B
                    </span>
                  </div>
                )}
                {output && !aesMeta && state.settings.showMetadata && (
                  <div className="border-t border-border pt-3 text-[14px] text-muted-foreground tabular-nums">
                    {output.length} chars · {getUtf8ByteLength(output)} B
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Quiet technical note below instrument */}
      <div className="flex flex-col justify-between gap-3 text-[14px] leading-[1.6] text-muted-foreground sm:flex-row sm:items-center">
        <p className="max-w-[66ch]">
          {meta.warning ?? meta.summary}
        </p>
        {meta.formula && (
          <code className="shrink-0 font-mono text-[14px] text-foreground">
            {meta.formula}
          </code>
        )}
      </div>
    </div>
  )
}
