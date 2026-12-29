import { cn } from '@/lib/utils'

interface BrandMarkProps {
  className?: string
}

export function BrandMark({ className }: BrandMarkProps) {
  return (
    <div className={cn('flex items-center gap-2.5', className)}>
      <div className="flex size-7 shrink-0 items-center justify-center rounded-md border border-border bg-background">
        <svg viewBox="0 0 24 24" fill="none" className="size-4" aria-hidden="true">
          <path
            d="M12 3.2L5 6.3V11.8C5 16.3 8 20.1 12 21.3C16 20.1 19 16.3 19 11.8V6.3L12 3.2Z"
            stroke="var(--foreground)"
            strokeWidth="1.6"
            strokeLinejoin="round"
          />
          <circle cx="12" cy="10.8" r="1.8" stroke="var(--signal-green)" strokeWidth="1.6" />
          <path
            d="M12 12.6V16.2"
            stroke="var(--signal-green)"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        </svg>
      </div>
      <span className="truncate text-[14px] font-semibold tracking-[-0.02em] text-foreground group-data-[collapsible=icon]:hidden">
        CipherQuest
      </span>
    </div>
  )
}
