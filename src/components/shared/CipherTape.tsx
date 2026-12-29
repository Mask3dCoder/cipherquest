import { CheckIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface CipherTapeProps {
  ciphertext: string
  solved?: boolean
  label?: string
  className?: string
}

export function CipherTape({ ciphertext, solved = false, label, className }: CipherTapeProps) {
  const len = ciphertext.length
  const sizeClass =
    len <= 24
      ? 'text-[24px] sm:text-[32px] lg:text-[38px]'
      : len <= 64
        ? 'text-[22px] sm:text-[28px] lg:text-[32px]'
        : 'text-[22px] sm:text-[26px] lg:text-[28px]'

  return (
    <figure className={cn('cipher-tape w-full overflow-hidden', className)} aria-label={label ?? 'Intercepted ciphertext'}>
      <div className="flex flex-col gap-2 px-4 py-3.5 sm:px-6 sm:py-5">
        <p
          data-testid="cipher-tape-text"
          className={cn(
            'select-all font-mono font-medium leading-[1.35] tracking-[0.04em] text-tape-ink [overflow-wrap:anywhere]',
            sizeClass,
          )}
        >
          {ciphertext}
        </p>
        {solved && (
          <figcaption className="inline-flex items-center gap-2 self-start border-t border-tape-ink/20 pt-2 text-[14px] font-medium text-tape-ink">
            <CheckIcon className="size-4 shrink-0" aria-hidden="true" />
            <span>Solved</span>
          </figcaption>
        )}
      </div>
    </figure>
  )
}
