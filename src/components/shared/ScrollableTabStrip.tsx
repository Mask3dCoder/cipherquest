import { useCallback, useEffect, useRef, useState } from 'react'
import { ChevronLeftIcon, ChevronRightIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface ScrollableTabStripProps {
  children: React.ReactNode
  className?: string
  innerClassName?: string
}

export function ScrollableTabStrip({
  children,
  className,
  innerClassName,
}: ScrollableTabStripProps) {
  const scrollerRef = useRef<HTMLDivElement | null>(null)
  const [canScrollLeft, setCanScrollLeft] = useState(false)
  const [canScrollRight, setCanScrollRight] = useState(false)

  const updateScroll = useCallback(() => {
    const el = scrollerRef.current
    if (!el) return
    setCanScrollLeft(el.scrollLeft > 4)
    setCanScrollRight(el.scrollLeft + el.clientWidth < el.scrollWidth - 4)
  }, [])

  useEffect(() => {
    const el = scrollerRef.current
    if (!el) return
    updateScroll()
    el.addEventListener('scroll', updateScroll, { passive: true })
    window.addEventListener('resize', updateScroll)
    const ro = new ResizeObserver(updateScroll)
    ro.observe(el)
    if (el.firstElementChild) ro.observe(el.firstElementChild)
    return () => {
      el.removeEventListener('scroll', updateScroll)
      window.removeEventListener('resize', updateScroll)
      ro.disconnect()
    }
  }, [updateScroll])

  const scrollBy = (delta: number) => {
    scrollerRef.current?.scrollBy({ left: delta, behavior: 'smooth' })
  }

  return (
    <div className={cn('relative min-w-0', className)}>
      <div
        ref={scrollerRef}
        className={cn('overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden', innerClassName)}
      >
        {children}
      </div>

      {canScrollLeft && (
        <div className="pointer-events-none absolute inset-y-0 left-0 flex items-center bg-gradient-to-r from-canvas via-canvas/90 to-transparent pr-5">
          <button
            type="button"
            onClick={() => scrollBy(-140)}
            aria-label="Scroll tabs left"
            className="pointer-events-auto flex size-8 items-center justify-center rounded-[6px] text-foreground hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronLeftIcon className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}

      {canScrollRight && (
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center bg-gradient-to-l from-canvas via-canvas/90 to-transparent pl-5">
          <button
            type="button"
            onClick={() => scrollBy(140)}
            aria-label="Scroll more tabs right"
            className="pointer-events-auto flex size-8 items-center justify-center rounded-[6px] text-foreground hover:bg-raised focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <ChevronRightIcon className="size-4" aria-hidden="true" />
          </button>
        </div>
      )}
    </div>
  )
}
