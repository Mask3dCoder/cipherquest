import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: string
  description?: string
  actions?: React.ReactNode
  className?: string
}

export function PageHeader({ title, description, actions, className }: PageHeaderProps) {
  return (
    <div
      className={cn(
        'flex flex-col justify-between gap-4 sm:flex-row sm:items-end',
        className,
      )}
    >
      <div className="flex min-w-0 flex-col gap-2">
        <h1
          tabIndex={-1}
          className="w-fit rounded-[4px] text-[32px] font-semibold leading-[1.2] tracking-[-0.02em] text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          {title}
        </h1>
        {description && (
          <p className="max-w-[66ch] text-[16px] leading-[1.6] text-muted-foreground">
            {description}
          </p>
        )}
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-3">{actions}</div>}
    </div>
  )
}
