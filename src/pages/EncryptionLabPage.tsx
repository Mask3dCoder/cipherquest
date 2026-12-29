import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AlertCircleIcon,
  AlertTriangleIcon,
  ArrowRightIcon,
  CheckIcon,
  EyeIcon,
  EyeOffIcon,
  LockIcon,
  RefreshCwIcon,
  ShieldCheckIcon,
  Trash2Icon,
  UnlockIcon,
} from 'lucide-react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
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
  const [keyGenerated, setKeyGenerated] = useState(false)
  const [showKey, setShowKey] = useState(false)
  const [caesarShift, setCaesarShift] = useState('3')
  const [vigenereKey, setVigenereKey] = useState('KEY')
  const [columns, setColumns] = useState('4')
  const [output, setOutput] = useState('')
  const [isOutputStale, setIsOutputStale] = useState(false)
  const [aesMeta, setAesMeta] = useState<AesEncryptResult | null>(null)
  const [keyError, setKeyError] = useState<string | null>(null)
  const [messageError, setMessageError] = useState<string | null>(null)
  const [isWorking, setIsWorking] = useState(false)

  useEffect(() => {
    const handoff = consumeLabHandoff()
    if (handoff?.algorithm) setAlgorithm(handoff.algorithm)
    if (handoff?.text) setPlaintext(handoff.text)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const meta = ALGORITHM_MAP[algorithm]

  const markStale = () => {
    if (output) setIsOutputStale(true)
  }

  const activeKeyValue =
    meta.keyType === 'aes-key'
      ? aesKey
      : meta.keyType === 'shift'
        ? caesarShift
        : meta.keyType === 'keyword'
          ? vigenereKey
          : meta.keyType === 'columns'
            ? columns
            : ''

  const handleGenerateKey = async () => {
    try {
      const key = await generateAes256Key()
      setAesKey(key)
      setKeyGenerated(true)
      setShowKey(true)
      setKeyError(null)
      markStale()
    } catch (err) {
      setKeyError(err instanceof Error ? err.message : 'Unable to generate key.')
    }
  }

  const handleEncrypt = async () => {
    setKeyError(null)
    setMessageError(null)
    setAesMeta(null)

    if (!plaintext) {
      setMessageError('Enter a message to transform.')
      return
    }

    setIsWorking(true)
    try {
      let result = ''
      switch (algorithm) {
        case 'aes-256-gcm': {
          if (!aesKey.trim()) {
            setKeyError('Generate or paste a 256-bit Base64 key before encrypting.')
            setIsWorking(false)
            return
          }
          try {
            const enc = await aesGcmEncrypt(plaintext, aesKey)
            result = enc.payload
            setAesMeta(enc)
          } catch (err) {
            setKeyError(err instanceof Error ? err.message : 'Invalid AES-256 key.')
            setOutput('')
            setIsOutputStale(false)
            setIsWorking(false)
            return
          }
          break
        }
        case 'caesar': {
          const shift = Number(caesarShift)
          if (!caesarShift.trim() || !Number.isInteger(shift) || shift < 1 || shift > 25) {
            setKeyError('Enter a whole number between 1 and 25.')
            setIsWorking(false)
            return
          }
          result = caesarEncrypt(plaintext, shift)
          break
        }
        case 'vigenere':
          try {
            result = vigenereEncrypt(plaintext, vigenereKey)
          } catch (err) {
            setKeyError(err instanceof Error ? err.message : 'Enter a valid keyword.')
            setIsWorking(false)
            return
          }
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
            setKeyError('Enter a whole number between 2 and 20.')
            setIsWorking(false)
            return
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
      setIsOutputStale(false)
    } catch (err) {
      setOutput('')
      setIsOutputStale(false)
      setMessageError(err instanceof Error ? err.message : 'Encryption failed.')
    } finally {
      setIsWorking(false)
    }
  }

  const handleClear = () => {
    setPlaintext('')
    setOutput('')
    setIsOutputStale(false)
    setAesMeta(null)
    setKeyGenerated(false)
    setKeyError(null)
    setMessageError(null)
  }

  const handleSendToDecrypt = () => {
    if (!output) return
    setLabHandoff({ algorithm, text: output })
    if (algorithm === 'aes-256-gcm') {
      toast.info('Message copied to Decryption Lab — paste your key separately.')
    }
    navigate('/decrypt')
  }

  const postureText =
    meta.group === 'modern'
      ? 'Authenticated encryption (AEAD) protects privacy and detects tampering using a fresh 96-bit random IV (nonce) per message.'
      : meta.group === 'encoding'
        ? 'Public encoding — anyone can reverse it without a key. Not encryption.'
        : 'Classical cipher for learning only. Do not use for private data.'

  return (
    <div className="flex flex-col gap-4 animate-cq-enter">
      <PageHeader
        title="Encryption Lab"
        description="Encrypt or encode text in this browser. Keys never leave this tab."
      />

      <div className="grid gap-5 lg:grid-cols-12 lg:gap-8">
        {/* Left: Guided 1 → 2 → 3 → 4 Steps */}
        <div className="flex min-w-0 flex-col gap-3.5 lg:col-span-6">
          {/* Step 1: Choose method */}
          <section className="flex flex-col gap-2 border-b border-border pb-3">
            <Label htmlFor="enc-algorithm" className="text-[16px] font-semibold text-foreground">
              1. Choose method
            </Label>
            <AlgorithmSelect
              id="enc-algorithm"
              value={algorithm}
              onValueChange={(next) => {
                setAlgorithm(next)
                setOutput('')
                setIsOutputStale(false)
                setAesMeta(null)
                setKeyGenerated(false)
                setKeyError(null)
                setMessageError(null)
              }}
            />
            <p
              className={cn(
                'inline-flex items-start gap-2 text-[14px] leading-[1.45]',
                meta.group === 'modern' ? 'text-solved' : 'text-hint',
              )}
            >
              {meta.group === 'modern' ? (
                <ShieldCheckIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              ) : (
                <AlertTriangleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
              )}
              <span>{postureText}</span>
            </p>
          </section>

          {/* Step 2: Key */}
          <section className="flex flex-col gap-2 border-b border-border pb-3">
            <span className="text-[16px] font-semibold text-foreground">2. Key</span>

            {meta.keyType === 'aes-key' && (
              <>
                <div className="flex flex-wrap items-center gap-2">
                  <div className="flex min-w-[200px] flex-1 items-center gap-1.5">
                    <Input
                      id="enc-aes-key"
                      type={showKey ? 'text' : 'password'}
                      value={aesKey}
                      onChange={(e) => {
                        setAesKey(e.target.value)
                        setKeyGenerated(false)
                        setKeyError(null)
                        markStale()
                      }}
                      placeholder="Paste or generate a 256-bit key"
                      aria-label="256-bit Base64 key"
                      aria-invalid={Boolean(keyError)}
                      aria-describedby={keyError ? 'enc-key-error' : 'enc-key-note'}
                      className="flex-1 font-mono"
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
                  <Button type="button" variant="outline" size="default" onClick={handleGenerateKey}>
                    <RefreshCwIcon data-icon="inline-start" />
                    Generate key
                  </Button>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <p id="enc-key-note" className="text-[14px] text-hint">
                    Save this key outside the browser. A lost key cannot be recovered.
                  </p>
                  {keyGenerated && (
                    <span
                      role="status"
                      aria-live="polite"
                      className="inline-flex items-center gap-1.5 text-[14px] font-medium text-solved"
                    >
                      <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
                      256-bit key generated
                    </span>
                  )}
                </div>
              </>
            )}

            {meta.keyType === 'shift' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="enc-caesar-shift" className="text-[14px] text-muted-foreground">
                  Shift (1–25)
                </Label>
                <Input
                  id="enc-caesar-shift"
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
                  className="w-24 font-mono"
                />
              </div>
            )}

            {meta.keyType === 'keyword' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="enc-vig-key" className="text-[14px] text-muted-foreground">
                  Keyword (letters A–Z)
                </Label>
                <Input
                  id="enc-vig-key"
                  value={vigenereKey}
                  aria-invalid={Boolean(keyError)}
                  onChange={(e) => {
                    setVigenereKey(e.target.value)
                    setKeyError(null)
                    markStale()
                  }}
                  placeholder="e.g., SECRET"
                  className="w-52 font-mono"
                  spellCheck={false}
                />
              </div>
            )}

            {meta.keyType === 'columns' && (
              <div className="flex flex-wrap items-center gap-3">
                <Label htmlFor="enc-cols" className="text-[14px] text-muted-foreground">
                  Columns (2–20)
                </Label>
                <Input
                  id="enc-cols"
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
              <p id="enc-key-error" role="alert" className="inline-flex items-start gap-2 text-[14px] text-error">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{keyError}</span>
              </p>
            )}
          </section>

          {/* Step 3: Message */}
          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-2">
              <Label htmlFor="enc-plaintext" className="text-[16px] font-semibold text-foreground">
                3. Message
              </Label>
              {state.settings.showMetadata && (
                <span className="text-[14px] text-muted-foreground tabular-nums">
                  {plaintext.length} chars · {getUtf8ByteLength(plaintext)} B
                </span>
              )}
            </div>
            <Textarea
              id="enc-plaintext"
              value={plaintext}
              onChange={(e) => {
                setPlaintext(e.target.value)
                setMessageError(null)
                markStale()
              }}
              placeholder="Enter text to encrypt or encode..."
              aria-invalid={Boolean(messageError)}
              aria-describedby={messageError ? 'enc-message-error' : undefined}
              className="min-h-[88px] max-h-[132px] resize-y font-mono text-[15px] lg:min-h-[112px] lg:max-h-[160px]"
            />
            {messageError && (
              <p id="enc-message-error" role="alert" className="inline-flex items-start gap-2 text-[14px] text-error">
                <AlertCircleIcon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
                <span>{messageError}</span>
              </p>
            )}
          </section>

          {/* Step 4: Run */}
          <div className="flex flex-wrap items-center gap-3 pt-1">
            <span className="text-[16px] font-semibold text-foreground">4.</span>
            <Button onClick={handleEncrypt} disabled={isWorking} aria-busy={isWorking} size="default">
              <LockIcon data-icon="inline-start" />
              {isWorking ? 'Processing...' : meta.group === 'encoding' ? 'Encode' : 'Encrypt'}
            </Button>
            <Button type="button" variant="ghost" size="sm" onClick={handleClear}>
              <Trash2Icon data-icon="inline-start" />
              Clear
            </Button>
          </div>
        </div>

        {/* Right: Output Pane */}
        <section className="flex min-w-0 flex-col gap-3 rounded-[6px] border border-border bg-surface p-4 lg:col-span-6 lg:p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border pb-3">
            <h2 className="text-[20px] font-semibold text-foreground">
              {meta.group === 'encoding' ? 'Encoded message' : 'Encrypted message'}
            </h2>
            {output && !isOutputStale && (
              <span role="status" aria-live="polite" className="sr-only">
                {meta.group === 'encoding' ? 'Encoded message ready.' : 'Encrypted message ready.'}
              </span>
            )}
            {isOutputStale && (
              <span
                role="status"
                aria-live="polite"
                className="inline-flex items-center gap-1.5 text-[14px] font-medium text-hint"
              >
                <AlertTriangleIcon className="size-4 shrink-0" aria-hidden="true" />
                Out of date — run again
              </span>
            )}
          </div>

          <div className="flex min-h-[120px] flex-1 flex-col justify-between gap-4 lg:min-h-[180px]">
            {output ? (
              <p
                className={cn(
                  'select-all break-all whitespace-pre-wrap font-mono text-[15px] leading-[1.6]',
                  isOutputStale ? 'text-muted-foreground' : 'text-foreground',
                )}
              >
                {output}
              </p>
            ) : (
              <p className="text-[14px] leading-[1.6] text-muted-foreground">
                Your result will appear here after step 4.
              </p>
            )}

            {output && (
              <div className="flex flex-col gap-3 border-t border-border pt-4">
                <div className="flex flex-wrap items-center gap-2">
                  <CopyButton
                    value={output}
                    label="Copy message"
                    toastMessage="Message copied"
                    variant="outline"
                    size="sm"
                  />
                  {meta.keyType !== 'none' && activeKeyValue && (
                    <CopyButton
                      value={activeKeyValue}
                      label="Copy key"
                      toastMessage="Key copied — share it separately"
                      variant="outline"
                      size="sm"
                    />
                  )}
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={handleSendToDecrypt}
                  >
                    <UnlockIcon data-icon="inline-start" />
                    Decrypt this
                  </Button>
                </div>

                {meta.keyType !== 'none' && (
                  <p className="text-[14px] text-hint">
                    Share the key separately from the encrypted message.
                  </p>
                )}

                {aesMeta && (
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[14px] text-muted-foreground tabular-nums">
                    <span>Format <span className="font-mono text-foreground">CQ1</span></span>
                    <span>IV <span className="text-foreground">{aesMeta.ivBits}-bit</span></span>
                    <span>Tag <span className="text-foreground">{aesMeta.tagBits}-bit GCM</span></span>
                    <span>
                      {aesMeta.plaintextBytes} B <ArrowRightIcon className="mx-0.5 inline size-4" aria-hidden="true" /> {aesMeta.ciphertextBytes} B
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>
        </section>
      </div>
    </div>
  )
}
