import { CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CipherTapeProps {
  ciphertext: string
  plaintext?: string
  revealState?: 'cipher' | 'flipping' | 'revealed'
  solved?: boolean
  shakeKey?: number
  label?: string
  className?: string
}

export function CipherTape({
  ciphertext,
  plaintext,
  revealState = 'cipher',
  solved = false,
  shakeKey = 0,
  label,
  className,
}: CipherTapeProps) {
  const showPlain = (revealState === 'flipping' || revealState === 'revealed') && Boolean(plaintext)
  const display = showPlain ? (plaintext as string) : ciphertext
  const len = display.length
  const sizeClass =
    len <= 24
      ? 'text-[24px] sm:text-[32px] lg:text-[36px]'
      : len <= 64
        ? 'text-[22px] sm:text-[26px] lg:text-[30px]'
        : 'text-[22px] sm:text-[24px] lg:text-[28px]'

  const chars = Array.from(display)
  // Keep total flip completion strictly under 900ms (260ms char anim + max 520ms stagger = 780ms).
  const staggerMs = chars.length > 1 ? Math.min(28, 520 / (chars.length - 1)) : 0

  return (
    <figure
      key={shakeKey}
      className={cn(
        'cipher-tape w-full overflow-hidden',
        shakeKey > 0 && 'animate-cq-shake',
        className,
      )}
      aria-label={label ?? (showPlain ? 'Decoded plaintext' : 'Intercepted ciphertext')}
    >
      <div className="flex flex-col gap-2 px-4 py-3.5 sm:px-6 sm:py-4">
        <p
          data-testid="cipher-tape-text"
          className={cn(
            'select-all font-mono font-medium leading-[1.3] tracking-[0.04em] text-tape-ink [overflow-wrap:anywhere]',
            sizeClass,
          )}
        >
          {revealState === 'flipping' && plaintext
            ? chars.map((ch, idx) => (
                <span
                  key={`${idx}-${ch}`}
                  className="cipher-tape-flip-char"
                  style={{ animationDelay: `${Math.round(idx * staggerMs)}ms` }}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              ))
            : display}
        </p>
        {(solved || showPlain) && (
          <figcaption className="inline-flex items-center gap-2 self-start border-t border-tape-ink/15 pt-1.5 text-[14px] font-medium text-tape-ink">
            <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
            <span>{showPlain ? 'Decoded' : 'Solved'}</span>
          </figcaption>
        )}
      </div>
    </figure>
  )
}
