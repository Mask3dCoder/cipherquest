import * as React from "react"
import { cva, type VariantProps } from "class-variance-authority"
import { cn } from "cn"
import { Slot } from "radix-ui"

const buttonVariants = cva(
  "group/button inline-flex shrink-0 items-center justify-center rounded-[6px] border border-transparent bg-clip-padding text-[14px] font-medium whitespace-nowrap transition-colors outline-none select-none focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-canvas active:not-aria-[haspopup]:translate-y-px disabled:pointer-events-none disabled:opacity-45 aria-busy:cursor-wait aria-busy:opacity-80 aria-invalid:border-error aria-invalid:ring-2 aria-invalid:ring-error/40 [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-4",
  {
    variants: {
      variant: {
        default: "bg-primary text-primary-foreground hover:bg-primary/90 active:bg-primary/80",
        outline:
          "border-input bg-surface text-foreground hover:bg-raised active:bg-raised/80 aria-expanded:bg-raised aria-expanded:text-foreground",
        secondary:
          "border-border bg-surface text-foreground hover:bg-raised active:bg-raised/80 aria-expanded:bg-raised aria-expanded:text-foreground",
        ghost:
          "text-muted-foreground hover:bg-raised hover:text-foreground active:bg-raised/80 aria-expanded:bg-raised aria-expanded:text-foreground",
        destructive:
          "border-error/60 bg-error/15 text-error hover:bg-error/25 active:bg-error/30 focus-visible:border-error focus-visible:ring-error",
        link: "text-foreground underline underline-offset-4 hover:text-signal-cyan",
      },
      size: {
        default:
          "min-h-11 sm:min-h-10 gap-2 px-4 has-data-[icon=inline-end]:pr-3 has-data-[icon=inline-start]:pl-3",
        xs: "min-h-10 sm:min-h-8 gap-1.5 px-2.5 text-[14px] has-data-[icon=inline-end]:pr-2 has-data-[icon=inline-start]:pl-2 [&_svg:not([class*='size-'])]:size-3.5",
        sm: "min-h-11 sm:min-h-9 gap-1.5 px-3 text-[14px] has-data-[icon=inline-end]:pr-2.5 has-data-[icon=inline-start]:pl-2.5 [&_svg:not([class*='size-'])]:size-4",
        lg: "min-h-11 gap-2 px-6 text-[16px] has-data-[icon=inline-end]:pr-5 has-data-[icon=inline-start]:pl-5",
        icon: "min-h-11 min-w-11 sm:min-h-10 sm:min-w-10",
        "icon-xs": "size-9 sm:size-8 [&_svg:not([class*='size-'])]:size-3.5",
        "icon-sm": "min-h-11 min-w-11 sm:min-h-9 sm:min-w-9",
        "icon-lg": "size-11",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  }
)

function Button({
  className,
  variant = "default",
  size = "default",
  asChild = false,
  ...props
}: React.ComponentProps<"button"> &
  VariantProps<typeof buttonVariants> & {
    asChild?: boolean
  }) {
  const Comp = asChild ? Slot.Root : "button"

  return (
    <Comp
      data-slot="button"
      data-variant={variant}
      data-size={size}
      className={cn(buttonVariants({ variant, size, className }))}
      {...props}
    />
  )
}

export { Button, buttonVariants }
