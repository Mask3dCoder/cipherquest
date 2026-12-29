import * as React from "react"
import { cn } from "cn"

function Textarea({ className, ...props }: React.ComponentProps<"textarea">) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        "flex field-sizing-content min-h-24 w-full rounded-[6px] border border-input bg-surface px-3 py-2 text-[16px] text-foreground transition-colors outline-none placeholder:text-muted-foreground/85 hover:border-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:cursor-not-allowed disabled:opacity-50 data-[state=success]:border-solved data-[state=success]:ring-2 data-[state=success]:ring-solved/40 aria-invalid:border-error aria-invalid:ring-2 aria-invalid:ring-error/40 md:text-[15px]",
        className
      )}
      {...props}
    />
  )
}

export { Textarea }
