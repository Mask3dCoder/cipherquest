import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { ArrowLeftIcon, ArrowRightIcon, SearchIcon } from 'lucide-react'
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from '@/components/ui/accordion'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { PageHeader } from '@/components/shared/PageHeader'
import { ScrollableTabStrip } from '@/components/shared/ScrollableTabStrip'
import { useApp } from '@/context/AppContext'
import type { Difficulty } from '@/data/challenges'
import {
  GLOSSARY_ENTRIES,
  MORSE_REFERENCE_LETTERS,
  MORSE_REFERENCE_NUMBERS,
} from '@/data/learning'
import { caesarEncrypt, morseEncode, vigenereEncrypt } from '@/lib/crypto'

const LESSONS = [
  { id: 'fundamentals', label: 'Fundamentals' },
  { id: 'classical', label: 'Classical Ciphers' },
  { id: 'encodings', label: 'Morse & Encodings' },
  { id: 'modern', label: 'Modern Crypto' },
  { id: 'glossary', label: 'Glossary' },
] as const

type LessonId = (typeof LESSONS)[number]['id']

export function LearningCentrePage() {
  const navigate = useNavigate()
  const { setActiveDifficulty, setCurrentLevel } = useApp()

  const [activeLesson, setActiveLesson] = useState<LessonId>('fundamentals')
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

  const tryChallenge = (difficulty: Difficulty, levelIndex: number) => {
    setActiveDifficulty(difficulty)
    setCurrentLevel(difficulty, levelIndex)
    navigate('/challenges')
  }

  const lessonIdx = LESSONS.findIndex((l) => l.id === activeLesson)
  const prevLesson = lessonIdx > 0 ? LESSONS[lessonIdx - 1] : null
  const nextLesson = lessonIdx < LESSONS.length - 1 ? LESSONS[lessonIdx + 1] : null

  const goToLesson = (id: LessonId) => {
    setActiveLesson(id)
    document.getElementById('main-content')?.scrollIntoView({ behavior: 'auto', block: 'start' })
  }

  const LessonFooter = () => (
    <div className="mt-10 flex flex-wrap items-center justify-between gap-3 border-t border-border pt-6">
      {prevLesson ? (
        <Button type="button" variant="outline" size="sm" onClick={() => goToLesson(prevLesson.id)}>
          <ArrowLeftIcon data-icon="inline-start" />
          Previous: {prevLesson.label}
        </Button>
      ) : (
        <span className="text-[14px] text-muted-foreground">First lesson</span>
      )}
      {nextLesson ? (
        <Button type="button" variant="outline" size="sm" onClick={() => goToLesson(nextLesson.id)}>
          Next: {nextLesson.label}
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      ) : (
        <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('beginner', 0)}>
          Try a challenge
          <ArrowRightIcon data-icon="inline-end" />
        </Button>
      )}
    </div>
  )

  return (
    <div className="flex flex-col gap-8 animate-cq-enter">
      <PageHeader
        title="Learning Centre"
        description="Core concepts, classical ciphers, encodings, and modern encryption — each paired with a matching challenge."
      />

      <Tabs
        value={activeLesson}
        onValueChange={(v) => setActiveLesson(v as LessonId)}
        className="flex flex-col gap-8"
      >
        <ScrollableTabStrip className="border-b border-border">
          <TabsList className="h-auto w-max justify-start gap-6 rounded-none bg-transparent p-0">
            {LESSONS.map((lesson) => (
              <TabsTrigger
                key={lesson.id}
                value={lesson.id}
                className="relative min-h-11 rounded-none border-0 bg-transparent px-0 pt-0 pb-3 text-[14px] font-normal text-muted-foreground shadow-none data-active:bg-transparent data-active:font-medium data-active:text-foreground data-active:shadow-none after:absolute after:inset-x-0 after:bottom-0 after:h-[2px] after:bg-foreground after:opacity-0 data-active:after:opacity-100 sm:min-h-10"
              >
                {lesson.label}
              </TabsTrigger>
            ))}
          </TabsList>
        </ScrollableTabStrip>

        {/* Fundamentals */}
        <TabsContent value="fundamentals" className="mt-0">
          <article className="flex max-w-[66ch] flex-col gap-8 text-[16px] leading-[1.65] text-muted-foreground">
            <section className="flex flex-col gap-3">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Introduction to cryptography
              </h2>
              <p>
                Cryptography transforms readable data (<span className="text-foreground">plaintext</span>) into a form that unauthorized parties cannot inspect or tamper with. Modern practice follows <span className="text-foreground">Kerckhoffs&apos;s Principle</span>: assume an attacker knows the method completely, so secrecy must depend solely on the key.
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
                Encodings like Base64, Hexadecimal, Binary, and Morse convert bytes into printable formats using a public standard and <span className="text-foreground">no secret key</span>. Anyone can reverse them immediately. Never treat Base64 as protection for passwords or secrets.
              </p>
            </section>

            <section className="flex flex-col gap-3 border-t border-border pt-6">
              <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                Keys, nonces, and key space
              </h2>
              <p>
                A Caesar cipher only has <code className="font-mono text-[15px] text-foreground">25</code> shifts. AES-256 has <code className="font-mono text-[15px] text-foreground">2²⁵⁶</code> possible keys. Pairing a secret key with a unique random <span className="text-foreground">nonce</span> (also called an <span className="text-foreground">IV</span>, or initialization vector — a number used only once) ensures encrypting the same message twice never produces identical output.
              </p>
              <div>
                <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('beginner', 0)}>
                  Try it: Level 1, First Intercept
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </section>
          </article>
          <LessonFooter />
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
              <div className="flex flex-wrap items-center justify-between gap-3">
                <span className="text-[14px] text-muted-foreground">Only 25 keys exist; easy to brute-force.</span>
                <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('beginner', 0)}>
                  Try a Caesar challenge
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </section>

            <section className="flex flex-col gap-4 border-t border-border pt-8">
              <div className="flex flex-col gap-2">
                <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
                  Vigenère Cipher
                </h2>
                <p className="text-[16px] leading-[1.65] text-muted-foreground">
                  A polyalphabetic cipher repeating a keyword across letters. Known as &ldquo;le chiffre indéchiffrable&rdquo; until Charles Babbage and Friedrich Kasiski broke it in the 19th century.
                </p>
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
              <div className="flex justify-end">
                <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('intermediate', 0)}>
                  Try a Vigenère challenge
                  <ArrowRightIcon data-icon="inline-end" />
                </Button>
              </div>
            </section>
          </article>
          <LessonFooter />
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

            <div className="flex flex-wrap gap-3">
              <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('beginner', 1)}>
                Try a Morse challenge
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
              <Button type="button" variant="outline" size="sm" onClick={() => tryChallenge('advanced', 7)}>
                Try a Base64 challenge
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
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
          <LessonFooter />
        </TabsContent>

        {/* Modern Crypto */}
        <TabsContent value="modern" className="mt-0">
          <article className="flex max-w-[66ch] flex-col gap-6 text-[16px] leading-[1.65] text-muted-foreground">
            <h2 className="text-[20px] font-semibold leading-[1.3] text-foreground">
              Modern authenticated encryption (AES-256-GCM)
            </h2>
            <p>
              Real software never invents its own cipher. CipherQuest&apos;s labs delegate modern encryption directly to your browser&apos;s built-in <code className="rounded-[4px] bg-surface px-1.5 py-0.5 font-mono text-[15px] text-foreground">window.crypto.subtle</code> implementation. AES-256-GCM is an <span className="text-foreground">AEAD</span> scheme (Authenticated Encryption with Associated Data) — meaning it both hides the message and detects any tampering.
            </p>
            <ol className="flex flex-col gap-4 border-t border-border pt-6 text-[16px]">
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">1.</span>
                <span><strong className="font-medium text-foreground">256-bit key:</strong> Randomly generated secret key — never silently derived from weak words.</span>
              </li>
              <li className="flex gap-3">
                <span className="text-[14px] text-muted-foreground tabular-nums">2.</span>
                <span><strong className="font-medium text-foreground">Fresh 96-bit nonce (IV):</strong> Initialization vector — a unique random value created for every encryption so identical messages encrypt differently.</span>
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
            <div>
              <Button type="button" variant="outline" size="sm" onClick={() => navigate('/encrypt')}>
                Try AES-256-GCM in Encryption Lab
                <ArrowRightIcon data-icon="inline-end" />
              </Button>
            </div>
          </article>
          <LessonFooter />
        </TabsContent>

        {/* Glossary */}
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
          <LessonFooter />
        </TabsContent>
      </Tabs>
    </div>
  )
}
