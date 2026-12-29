import { useState } from 'react'
import { ChevronDownIcon, ChevronRightIcon, MinusIcon, PlusIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ'.split('')

export function CaesarShiftStrip() {
  const [open, setOpen] = useState(false)
  const [shift, setShift] = useState(0)

  const shiftedRow = ALPHABET.map((_, idx) => ALPHABET[(idx + shift) % 26])

  return (
    <div className="flex flex-col gap-2">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        className="inline-flex w-fit items-center gap-1.5 rounded-[6px] px-1 py-1 text-[14px] text-muted-foreground transition-colors hover:bg-raised hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        {open ? (
          <ChevronDownIcon className="size-4" aria-hidden="true" />
        ) : (
          <ChevronRightIcon className="size-4" aria-hidden="true" />
        )}
        <span>Shift strip</span>
      </button>

      {open && (
        <div className="flex flex-col gap-3 rounded-[6px] border border-border bg-surface p-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <label htmlFor="caesar-strip-range" className="text-[14px] text-foreground">
              Explore shift: <span className="font-semibold tabular-nums">+{shift}</span>
            </label>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Decrease shift"
                disabled={shift === 0}
                onClick={() => setShift((s) => Math.max(0, s - 1))}
              >
                <MinusIcon />
              </Button>
              <input
                id="caesar-strip-range"
                type="range"
                min={0}
                max={25}
                value={shift}
                onChange={(e) => setShift(Number(e.target.value))}
                className="h-2 w-32 cursor-pointer accent-signal-cyan sm:w-44"
              />
              <Button
                type="button"
                variant="outline"
                size="icon-sm"
                aria-label="Increase shift"
                disabled={shift === 25}
                onClick={() => setShift((s) => Math.min(25, s + 1))}
              >
                <PlusIcon />
              </Button>
            </div>
          </div>

          <div className="overflow-x-auto pb-1">
            <div className="grid w-max grid-cols-[64px_repeat(26,28px)] gap-y-1 font-mono text-[14px]">
              <span className="font-sans text-[14px] text-muted-foreground">Cipher</span>
              {shiftedRow.map((ch, idx) => (
                <span key={`c-${idx}`} className="text-center font-medium text-foreground">
                  {ch}
                </span>
              ))}
              <span className="font-sans text-[14px] text-muted-foreground">Plain</span>
              {ALPHABET.map((ch, idx) => (
                <span key={`p-${idx}`} className="text-center text-muted-foreground">
                  {ch}
                </span>
              ))}
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
