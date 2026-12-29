import * as React from "react"
import { cn } from "cn"

function Input({ className, type, ...props }: React.ComponentProps<"input">) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(
        "h-10 w-full min-w-0 rounded-[6px] border border-input bg-surface px-3 py-2 text-[16px] text-foreground transition-colors outline-none file:inline-flex file:h-7 file:border-0 file:bg-transparent file:text-[14px] file:font-medium file:text-foreground placeholder:text-muted-foreground/85 hover:border-foreground/60 focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas disabled:pointer-events-none disabled:cursor-not-allowed disabled:opacity-50 data-[state=success]:border-solved data-[state=success]:ring-2 data-[state=success]:ring-solved/40 aria-invalid:border-error aria-invalid:ring-2 aria-invalid:ring-error/40 md:text-[15px]",
        className
      )}
      {...props}
    />
  )
}

export { Input }
