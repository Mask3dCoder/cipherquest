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
    <div className="flex flex-col gap-7 animate-cq-enter">
      <PageHeader
        title="Learning Centre"
        description="Core concepts, classical ciphers, signal encodings, and modern authenticated encryption."
      />

      <Tabs defaultValue="fundamentals" className="flex flex-col gap-8">
        <div className="border-b border-border overflow-x-auto">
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
                className="relative rounded-none border-0 bg-transparent px-0 pb-3 pt-0 text-[13px] font-normal text-muted-foreground shadow-none data-active:bg-transparent data-active:font-medium data-active:text-foreground data-active:shadow-none after:absolute after:inset-x-0 after:bottom-0 after:h-[1.5px] after:bg-foreground after:opacity-0 data-active:after:opacity-100"
              >
                {label}
              </TabsTrigger>
            ))}
          </TabsList>
        </div>

        {/* Fundamentals — open editorial prose */}
        <TabsContent value="fundamentals" className="mt-0">
          <article className="flex max-w-[68ch] flex-col gap-9 text-[15px] leading-[1.7] text-muted-foreground">
            <section className="flex flex-col gap-2.5">
              <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                Introduction to cryptography
              </h2>
              <p>
                Cryptography transforms readable data (<span className="text-foreground">plaintext</span>) into a form that unauthorized parties cannot inspect or tamper with. Modern practice follows <span className="text-foreground">Kerckhoffs&apos;s Principle</span>: assume an attacker knows the algorithm completely, so secrecy must depend solely on the key.
              </p>
            </section>

            <section className="flex flex-col gap-2.5 border-t border-border pt-7">
              <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                Encryption vs. decryption
              </h2>
              <p>
                Encryption combines plaintext and a key to produce ciphertext. Decryption reverses that operation when given the matching key.
              </p>
              <div className="mt-1 border-l-2 border-border bg-surface-recessed px-4 py-3 font-mono text-[13px] text-foreground">
                Encrypt(P, K) → C &nbsp;&nbsp;|&nbsp;&nbsp; Decrypt(C, K) → P
              </div>
            </section>

            <section className="flex flex-col gap-2.5 border-t border-border pt-7">
              <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                Encoding is not encryption
              </h2>
              <p>
                Encodings like Base64, Hexadecimal, Binary, and Morse convert bytes into printable or transmittable formats using a public standard and <span className="text-foreground">no secret key</span>. Anyone can reverse them immediately. Never treat Base64 as protection for passwords or secrets.
              </p>
            </section>

            <section className="flex flex-col gap-2.5 border-t border-border pt-7">
              <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                Keys, nonces, and key space
              </h2>
              <p>
                A Caesar cipher only has <code className="font-mono text-[13px] text-foreground">25</code> shifts. AES-256 has <code className="font-mono text-[13px] text-foreground">2²⁵⁶</code> possible keys — far beyond brute force. Pairing a secret key with a unique random <span className="text-foreground">nonce (IV)</span> ensures encrypting the same plaintext twice never yields identical ciphertext.
              </p>
            </section>
          </article>
        </TabsContent>

        {/* Classical Ciphers */}
        <TabsContent value="classical" className="mt-0">
          <article className="flex max-w-[68ch] flex-col gap-10">
            <section className="flex flex-col gap-4">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                  Caesar Cipher
                </h2>
                <p className="text-[15px] leading-[1.7] text-muted-foreground">
                  A monoalphabetic substitution that shifts each letter forward by a fixed offset modulo 26. Historically attributed to Julius Caesar (shift of 3).
                </p>
              </div>
              <div className="border-l-2 border-border bg-surface-recessed px-4 py-2.5 font-mono text-[13px] text-foreground">
                E(x) = (x + n) mod 26 &nbsp;&nbsp;|&nbsp;&nbsp; D(x) = (x − n) mod 26
              </div>
              <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Original</span>
                  <div className="flex h-8 items-center rounded-md bg-background px-3 font-mono text-[12px] text-foreground">
                    HELLO
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="learn-caesar-shift" className="text-[11px] text-muted-foreground">
                    Shift (1–25)
                  </Label>
                  <Input
                    id="learn-caesar-shift"
                    type="number"
                    min={1}
                    max={25}
                    value={caesarShift}
                    onChange={(e) => setCaesarShift(Number(e.target.value) || 0)}
                    className="h-8 bg-background font-mono text-[12px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Output</span>
                  <div className="flex h-8 items-center rounded-md bg-surface-recessed px-3 font-mono text-[12px] text-signal-green">
                    {caesarResult}
                  </div>
                </div>
              </div>
              <p className="text-[13px] text-muted-foreground">
                Only 25 keys exist; vulnerable to instant brute force and frequency analysis.
              </p>
            </section>

            <section className="flex flex-col gap-4 border-t border-border pt-8">
              <div className="flex flex-col gap-1.5">
                <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                  Vigenère Cipher
                </h2>
                <p className="text-[15px] leading-[1.7] text-muted-foreground">
                  A polyalphabetic cipher repeating a keyword across letters. Known as &ldquo;le chiffre indéchiffrable&rdquo; for centuries until Charles Babbage and Friedrich Kasiski broke it in the 19th century.
                </p>
              </div>
              <div className="border-l-2 border-border bg-surface-recessed px-4 py-2.5 font-mono text-[13px] text-foreground">
                E(xᵢ) = (xᵢ + kᵢ) mod 26 &nbsp;&nbsp;|&nbsp;&nbsp; HELLOWORLD + KEY → RIJVSUYVJN
              </div>
              <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-3 sm:items-end">
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Original</span>
                  <div className="flex h-8 items-center rounded-md bg-background px-3 font-mono text-[12px] text-foreground">
                    HELLOWORLD
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <Label htmlFor="learn-vig-key" className="text-[11px] text-muted-foreground">
                    Keyword
                  </Label>
                  <Input
                    id="learn-vig-key"
                    value={vigenereKey}
                    onChange={(e) => setVigenereKey(e.target.value)}
                    className="h-8 bg-background font-mono text-[12px]"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <span className="text-[11px] text-muted-foreground">Output</span>
                  <div className="flex h-8 items-center rounded-md bg-surface-recessed px-3 font-mono text-[12px] text-signal-green">
                    {vigenereResult}
                  </div>
                </div>
              </div>
            </section>
          </article>
        </TabsContent>

        {/* Morse & Encodings */}
        <TabsContent value="encodings" className="mt-0">
          <article className="flex max-w-3xl flex-col gap-7">
            <div className="flex max-w-[65ch] flex-col gap-1.5">
              <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
                International Morse Code
              </h2>
              <p className="text-[15px] leading-[1.7] text-muted-foreground">
                Developed in the 1830s for telegraphy. Dots (<code className="font-mono text-foreground">.</code>) and dashes (<code className="font-mono text-foreground">-</code>) are separated by spaces between letters and <code className="font-mono text-foreground">/</code> between words. Morse is a public signaling standard, not encryption.
              </p>
            </div>

            <div className="grid gap-3 rounded-lg border border-border bg-card p-4 sm:grid-cols-2 sm:items-end">
              <div className="flex flex-col gap-1">
                <Label htmlFor="learn-morse-input" className="text-[11px] text-muted-foreground">
                  Text to encode
                </Label>
                <Input
                  id="learn-morse-input"
                  value={morseText}
                  onChange={(e) => setMorseText(e.target.value)}
                  placeholder="SOS"
                  className="h-8 bg-background font-mono text-[12px]"
                />
              </div>
              <div className="flex flex-col gap-1">
                <span className="text-[11px] text-muted-foreground">Morse output</span>
                <div className="flex min-h-8 items-center break-all rounded-md bg-surface-recessed px-3 py-1.5 font-mono text-[12px] text-signal-green">
                  {morseResult || '—'}
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[12px] font-medium text-muted-foreground">Letters (A–Z)</h3>
              <div className="grid grid-cols-3 border-t border-l border-border sm:grid-cols-6 md:grid-cols-9">
                {MORSE_REFERENCE_LETTERS.map(([ch, code]) => (
                  <div
                    key={ch}
                    className="flex items-center justify-between border-r border-b border-border px-2.5 py-2 font-mono text-[12px]"
                  >
                    <span className="font-medium text-foreground">{ch}</span>
                    <span className="text-muted-foreground">{code}</span>
                  </div>
                ))}
              </div>
            </div>

            <div className="flex flex-col gap-3">
              <h3 className="text-[12px] font-medium text-muted-foreground">Digits (0–9)</h3>
              <div className="grid grid-cols-2 border-t border-l border-border sm:grid-cols-5">
                {MORSE_REFERENCE_NUMBERS.map(([ch, code]) => (
                  <div
                    key={ch}
                    className="flex items-center justify-between border-r border-b border-border px-2.5 py-2 font-mono text-[12px]"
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
          <article className="flex max-w-[68ch] flex-col gap-5 text-[15px] leading-[1.7] text-muted-foreground">
            <h2 className="text-[19px] font-medium tracking-[-0.02em] text-foreground">
              Modern authenticated encryption (AES-256-GCM)
            </h2>
            <p>
              Real software never invents its own cipher. CipherQuest&apos;s labs delegate modern encryption directly to your browser&apos;s audited <code className="rounded bg-card px-1.5 py-0.5 font-mono text-[13px] text-foreground">window.crypto.subtle</code> implementation.
            </p>
            <ol className="flex flex-col gap-3 border-t border-border pt-5 text-[14px]">
              <li className="flex gap-3">
                <span className="font-mono text-[12px] text-muted-foreground">1.</span>
                <span><strong className="font-medium text-foreground">256-bit key:</strong> Generated via CSPRNG — never silently derived from weak words.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-[12px] text-muted-foreground">2.</span>
                <span><strong className="font-medium text-foreground">Fresh 96-bit nonce:</strong> Created with <code className="font-mono text-[12px] text-foreground">crypto.getRandomValues</code> on every encryption.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-[12px] text-muted-foreground">3.</span>
                <span><strong className="font-medium text-foreground">128-bit GCM auth tag:</strong> Any bit flip in the key, IV, or ciphertext fails decryption closed.</span>
              </li>
              <li className="flex gap-3">
                <span className="font-mono text-[12px] text-muted-foreground">4.</span>
                <span><strong className="font-medium text-foreground">Local key hygiene:</strong> Keys are never written to <code className="font-mono text-[12px] text-foreground">localStorage</code> or logged.</span>
              </li>
            </ol>
          </article>
        </TabsContent>

        {/* Searchable Glossary */}
        <TabsContent value="glossary" className="mt-0 flex max-w-2xl flex-col gap-5">
          <div className="relative max-w-sm">
            <SearchIcon className="pointer-events-none absolute top-1/2 left-2.5 size-3.5 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={glossaryQuery}
              onChange={(e) => setGlossaryQuery(e.target.value)}
              placeholder="Search terms..."
              aria-label="Search glossary"
              className="h-8 bg-card pl-8 text-[13px]"
            />
          </div>

          {filteredGlossary.length === 0 ? (
            <p className="py-4 text-[13px] text-muted-foreground">
              No terms match &ldquo;{glossaryQuery}&rdquo;.
            </p>
          ) : (
            <Accordion type="multiple" className="w-full border-t border-border">
              {filteredGlossary.map((entry) => (
                <AccordionItem key={entry.term} value={entry.term} className="border-border">
                  <AccordionTrigger className="py-3.5 text-left text-[14px] font-medium hover:no-underline">
                    <span className="flex flex-wrap items-baseline gap-2.5 pr-2">
                      <span>{entry.term}</span>
                      <span className="text-[11px] font-normal text-muted-foreground">
                        {entry.category}
                      </span>
                    </span>
                  </AccordionTrigger>
                  <AccordionContent className="max-w-[65ch] pb-4 text-[13px] leading-relaxed text-muted-foreground">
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
