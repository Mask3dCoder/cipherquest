import { useMemo, useState } from 'react'
import { SearchIcon } from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/shared/PageHeader'
import {
  GLOSSARY_ENTRIES,
  MORSE_REFERENCE_LETTERS,
  MORSE_REFERENCE_NUMBERS,
} from '@/data/learning'
import {
  caesarEncrypt,
  morseEncode,
  vigenereEncrypt,
} from '@/lib/crypto'

export function LearningCentrePage() {
  const [caesarShift, setCaesarShift] = useState(3)
  const [vigenereKey, setVigenereKey] = useState('KEY')
  const [morseText, setMorseText] = useState('SOS')
  const [glossaryQuery, setGlossaryQuery] = useState('')

  const caesarResult = caesarEncrypt('HELLO', caesarShift)
  const vigenereResult = useMemo(() => {
    try {
      return vigenereEncrypt('HELLOWORLD', vigenereKey)
    } catch {
      return 'Enter at least one letter (A–Z)'
    }
  }, [vigenereKey])
  const morseResult = morseEncode(morseText)

  const filteredGlossary = useMemo(() => {
    const q = glossaryQuery.trim().toLowerCase()
    if (!q) return GLOSSARY_ENTRIES
    return GLOSSARY_ENTRIES.filter(
      (entry) =>
        entry.term.toLowerCase().includes(q) ||
        entry.definition.toLowerCase().includes(q) ||
        entry.category.toLowerCase().includes(q),
    )
  }, [glossaryQuery])

  return (
    <div className="flex flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Learning Centre"
        description="Core concepts, classical ciphers, signal encodings, and modern authenticated encryption."
      />

      <Tabs defaultValue="fundamentals" className="flex flex-col gap-8">
        <div className="overflow-x-auto border-b border-border">
          <TabsList className="h-auto w-max justify-start gap-6 rounded-none bg-transparent p-0">
            {[
              ['fundamentals', 'Fundamentals'],
              ['classical', 'Classical Ciphers'],
              ['encodings', 'Morse & Encodings'],
              ['modern', 'Modern Crypto'],
              ['glossary', 'Glossary'],
            ].map(([val, label]) => (
              <TabsTrigger
                key={val}
                value={val}
                className="relative rounded-none border-0 bg-transparent px-0 pt-0 pb-3 text-[14px] font-normal text-muted-foreground shadow-none data-active:bg-transparent data-active:font-medium data-active:text-foreground data-active:shadow-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground after:opacity-0 data-active:after:opacity-100"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Fundamentals — open editorial prose */}
        <TabsContent value="fundamentals" className="mt-0">
          <article className="flex max-w-[66ch] flex-col gap-8 text-[16px] leading-[1.65] text-muted-foreground">
            <section className="flex flex-col gap-3">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Introduction to cryptography
              </h2>
              <p>
                Cryptography transforms readable data (<span className="text-foreground">plaintext</span>) into a form that unauthorized parties cannot inspect or tamper with. Modern practice follows <span className="text-foreground">Kerckhoffs&apos;s Principle</span>: assume an attacker knows the algorithm completely, so secrecy must depend solely on the key.
              </p>
            </section>

            <section className="flex flex-col gap-3 border-t border-border pt-6">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Encryption vs. decryption
              </h2>
              <p>
                Encryption combines plaintext and a key to produce ciphertext. Decryption reverses that operation when given the matching key.
              </p>
              <div className="mt-1 border-l-2 border-input bg-surface px-4 py-3 font-mono text-[15px] text-foreground">
                Encrypt(P, K) → C &nbsp;&nbsp;|&nbsp;&nbsp; Decrypt(C, K) → P
              </div>
            </section>

            <section className="flex flex-col gap-3 border-t border-border pt-6">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Encoding is not encryption
              </h2>
              <p>
                Encodings like Base64, Hexadecimal, Binary, and Morse convert bytes into printable or transmittable formats using a public standard and <span className="text-foreground">no secret key</span>. Anyone can reverse them immediately. Never treat Base64 as protection for passwords or secrets.
              </p>
            </section>

            <section className="flex flex-col gap-3 border-t border-border pt-6">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Keys, nonces, and key space
              </h2>
              <p>
                A Caesar cipher only has <code className="font-mono text-[15px] text-foreground">25</code> shifts. AES-256 has <code className="font-mono text-[15px] text-foreground">2²⁵⁶</code> possible keys — far beyond brute force. Pairing a secret key with a unique random <span className="text-foreground">nonce (IV)</span> ensures encrypting the same plaintext twice never yields identical ciphertext.
              </p>
            </section>
          </article>
        </TabsContent>

        {/* Classical Ciphers */}
        <TabsContent value="classical" className="mt-0">
          <article className="flex max-w-[66ch] flex-col gap-12">
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-2">
                <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                  Caesar Cipher
                </h2>
                <p className="text-[16px] leading-[1.65] text-muted-foreground">
                  A monoalphabetic substitution that shifts each letter forward by a fixed offset modulo 26. Historically attributed to Julius Caesar (shift of 3).
                </p>
              </div>
              <div className="border-l-2 border-input bg-surface px-4 py-3 font-mono text-[15px] text-foreground">
                E(x) = (x + n) mod 26 &nbsp;&nbsp;|&nbsp;&nbsp; D(x) = (x − n) mod 26
              </div>
              <div className="grid gap-4 rounded-[6px] border border-border bg-surface p-4 sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] text-muted-foreground">Original</span>
                  <div className="flex h-10 items-center rounded-[6px] bg-canvas px-3 font-mono text-[15px] text-foreground">
                    HELLO
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="learn-caesar-shift" className="text-[14px] text-muted-foreground">
                    Shift (1–25)
                  </Label>
                  <Input
                    id="learn-caesar-shift"
                    type="number"
                    min={1}
                    max={25}
                    value={caesarShift}
                    onChange={(e) => setCaesarShift(Number(e.target.value) || 0)}
                    className="bg-canvas font-mono"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] text-muted-foreground">Output</span>
                  <div className="flex h-10 items-center rounded-[6px] bg-canvas px-3 font-mono text-[15px] text-solved">
                    {caesarResult}
                  </div>
                </div>
              </div>
              <p className="text-[14px] text-muted-foreground">
                Only 25 keys exist; vulnerable to instant brute force and frequency analysis.
              </p>
            </section>

            <section className="flex flex-col gap-4 border-t border-border pt-8">
              <div className="flex flex-col gap-2">
                <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                  Vigenère Cipher
                </h2>
                <p className="text-[16px] leading-[1.65] text-muted-foreground">
                  A polyalphabetic cipher repeating a keyword across letters. Known as &ldquo;le chiffre indéchiffrable&rdquo; for centuries until Charles Babbage and Friedrich Kasiski broke it in the 19th century.
                </p>
              </div>
              <div className="border-l-2 border-input bg-surface px-4 py-3 font-mono text-[15px] text-foreground">
                E(xᵢ) = (xᵢ + kᵢ) mod 26 &nbsp;&nbsp;|&nbsp;&nbsp; HELLOWORLD + KEY → RIJVSUYVJN
              </div>
              <div className="grid gap-4 rounded-[6px] border border-border bg-surface p-4 sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] text-muted-foreground">Original</span>
                  <div className="flex h-10 items-center rounded-[6px] bg-canvas px-3 font-mono text-[15px] text-foreground">
                    HELLOWORLD
                  </div>
                </div>
                <div className="flex flex-col gap-2">
                  <Label htmlFor="learn-vig-key" className="text-[14px] text-muted-foreground">
                    Keyword
                  </Label>
                  <Input
                    id="learn-vig-key"
                    value={vigenereKey}
                    onChange={(e) => setVigenereKey(e.target.value)}
                    className="bg-canvas font-mono"
                  />
                </div>
                <div className="flex flex-col gap-2">
                  <span className="text-[14px] text-muted-foreground">Output</span>
                  <div className="flex h-10 items-center rounded-[6px] bg-canvas px-3 font-mono text-[15px] text-solved">
                    {vigenereResult}
                  </div>
                </div>
              </div>
            </section>
          </article>
        </TabsContent>

        {/* Morse & Encodings */}
        <TabsContent value="encodings" className="mt-0">
          <article className="flex max-w-3xl flex-col gap-8">
            <div className="flex max-w-[66ch] flex-col gap-2">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                International Morse Code
              </h2>
              <p className="text-[16px] leading-[1.65] text-muted-foreground">
                Developed in the 1830s for telegraphy. Dots (<code className="font-mono text-foreground">.</code>) and dashes (<code className="font-mono text-foreground">-</code>) are separated by spaces between letters and <code className="font-mono text-foreground">/</code> between words. Morse is a public signaling standard, not encryption.
              </p>
            </div>

            <div className="grid gap-4 rounded-[6px] border border-border bg-surface p-4 sm:grid-cols-2 sm:items-end">
              <div className="flex flex-col gap-2">
                <Label htmlFor="learn-morse-input" className="text-[14px] text-muted-foreground">
                  Text to encode
                </Label>
                <Input
                  id="learn-morse-input"
                  value={morseText}
                  onChange={(e) => setMorseText(e.target.value)}
                  placeholder="SOS"
                  className="bg-canvas font-mono"
                />
              </div>
              <div className="flex flex-col gap-2">
                <span className="text-[14px] text-muted-foreground">Morse output</span>
                <div className="flex min-h-10 items-center break-all rounded-[6px] bg-canvas px-3 py-2 font-mono text-[15px] text-solved">
                  {morseResult || '—'}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[14px] font-medium text-muted-foreground">Letters (A–Z)</h3>
              <div className="grid grid-cols-3 border-t border-l border-border sm:grid-cols-6 md:grid-cols-9">
                {MORSE_REFERENCE_LETTERS.map(([ch, code]) => (
                  <div
                    key={ch}
                    className="flex items-center justify-between border-r border-b border-border px-3 py-2 font-mono text-[14px]"
                  >
                    <span className="font-medium text-foreground">{ch}</span>
                    <span className="text-muted-foreground">{code}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[14px] font-medium text-muted-foreground">Digits (0–9)</h3>
              <div className="grid grid-cols-2 border-t border-l border-border sm:grid-cols-5">
                {MORSE_REFERENCE_NUMBERS.map(([ch, code]) => (
                  <div
                    key={ch}
                    className="flex items-center justify-between border-r border-b border-border px-3 py-2 font-mono text-[14px]"
                  >
                    <span className="font-medium text-foreground">{ch}</span>
                    <span className="text-muted-foreground">{code}</span>
                  </div>
                ))}
              </div>
            </div>
          </article>
        </TabsContent>

        {/* Modern Crypto */}
        <TabsContent value="modern" className="mt-0">
          <article className="flex max-w-[66ch] flex-col gap-6 text-[16px] leading-[1.65] text-muted-foreground">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
              Modern authenticated encryption (AES-256-GCM)
            </h2>
            <p>
              Real software never invents its own cipher. CipherQuest&apos;s labs delegate modern encryption directly to your browser&apos;s audited <code className="rounded-[4px] bg-surface px-1.5 py-0.5 font-mono text-[15px] text-foreground">window.crypto.subtle</code> implementation.
            </p>
            <ol className="flex flex-col gap-4 border-t border-border pt-6 text-[16px]">
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">1.</span>
                <span><strong className="font-medium text-foreground">256-bit key:</strong> Generated via CSPRNG — never silently derived from weak words.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">2.</span>
                <span><strong className="font-medium text-foreground">Fresh 96-bit nonce:</strong> Created with <code className="font-mono text-[14px] text-foreground">crypto.getRandomValues</code> on every encryption.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">3.</span>
                <span><strong className="font-medium text-foreground">128-bit GCM auth tag:</strong> Any bit flip in the key, IV, or ciphertext fails decryption closed.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">4.</span>
                <span><strong className="font-medium text-foreground">Local key hygiene:</strong> Keys are never written to <code className="font-mono text-[14px] text-foreground">localStorage</code> or logged.</span>
              </li>
            </ol>
          </article>
        </TabsContent>

        {/* Searchable Glossary */}
        <TabsContent value="glossary" className="mt-0 flex max-w-2xl flex-col gap-6">
          <div className="relative max-w-sm">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" aria-hidden="true" />
            <Input
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Search terms..."
              aria-label="Search glossary"
              className="pl-9"
            />
          </div>

          {filteredGlossary.length === 0 ? (
            <p className="py-4 text-[14px] text-muted-foreground">
              No terms match &ldquo;{glossaryQuery}&rdquo;.
            </p>
          ) : (
            <Accordion type="multiple" className="w-full border-t border-border">
              {filteredGlossary.map((entry) => (
                <AccordionItem key={entry.term} value={entry.term} className="border-border">
                  <AccordionTrigger className="py-4 text-left text-[16px] font-medium hover:no-underline">
                    <span className="flex flex-wrap items-baseline gap-3 pr-2">
                      <span>{entry.term}</span>
                      <span className="text-[14px] font-normal text-muted-foreground">
                        {entry.category}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="max-w-[66ch] pb-4 text-[14px] leading-[1.6] text-muted-foreground">
                    {entry.definition}
                  </AccordionContent>
                </AccordionItem>
              ))}
            </Accordion>
          )}
        </TabsContent>
      </Tabs>
    </div>
  )
}
