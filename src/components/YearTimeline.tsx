import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react'
import { MAX_YEAR, MIN_YEAR } from '../astronomy/calendar-date'

const SPAN = MAX_YEAR - MIN_YEAR
const YEARS = Array.from({ length: SPAN + 1 }, (_, i) => MIN_YEAR + i)

const position = (year: number) => `${((year - MIN_YEAR) / SPAN) * 100}%`
const clampYear = (year: number) => Math.min(Math.max(year, MIN_YEAR), MAX_YEAR)

interface YearTimelineProps {
  year: number
  /** Added to every label, for the Buddhist Era. Positions stay the same. */
  labelOffset: number
  onChange: (year: number) => void
}

export function YearTimeline({ year, labelOffset, onChange }: YearTimelineProps) {
  const ruler = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  // Round years depend on the era.
  const decades = YEARS.filter((option) => (option + labelOffset) % 10 === 0)
  const ticks = YEARS.map((option) => `M${option - MIN_YEAR} 0V${decades.includes(option) ? 10 : 5}`).join('')

  const moveTo = (next: number) => {
    const clamped = clampYear(next)
    if (clamped !== year) onChange(clamped)
  }

  const moveToPointer = (event: PointerEvent) => {
    const { left, width } = ruler.current!.getBoundingClientRect()
    moveTo(MIN_YEAR + Math.round(((event.clientX - left) / width) * SPAN))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const targets: Record<string, number> = {
      ArrowLeft: year - 1,
      ArrowDown: year - 1,
      ArrowRight: year + 1,
      ArrowUp: year + 1,
      PageDown: year - 10,
      PageUp: year + 10,
      Home: MIN_YEAR,
      End: MAX_YEAR,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    moveTo(target)
  }

  return (
    <div
      role="slider"
      tabIndex={0}
      aria-label="Year"
      aria-valuemin={MIN_YEAR}
      aria-valuemax={MAX_YEAR}
      aria-valuenow={year}
      aria-valuetext={String(year + labelOffset)}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
        moveToPointer(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) moveToPointer(event)
      }}
      onLostPointerCapture={() => setDragging(false)}
      className="group relative h-11 min-w-0 flex-1 cursor-ew-resize touch-pan-y rounded-md px-4 select-none"
    >
      <div ref={ruler} className="relative h-full text-xs text-secondary">
        <svg
          aria-hidden="true"
          viewBox={`0 0 ${SPAN} 10`}
          preserveAspectRatio="none"
          className="absolute top-3 h-2.5 w-full overflow-visible stroke-secondary/60"
        >
          <path d={ticks} vectorEffect="non-scaling-stroke" strokeWidth="1" />
        </svg>
        {decades.map((decade) => (
          <span
            key={decade}
            aria-hidden="true"
            style={{ left: position(decade) }}
            className={`absolute top-7 -translate-x-1/2 tabular-nums ${(decade + labelOffset) % 20 === 0 ? '' : 'max-md:hidden'}`}
          >
            {decade + labelOffset}
          </span>
        ))}
        <div
          aria-hidden="true"
          style={{ left: position(year) }}
          className="absolute top-1 h-6 w-0.5 -translate-x-1/2 rounded-full bg-accent transition-[width] group-hover:w-1"
        >
          <span
            className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-elevated px-2 py-1 text-sm font-medium text-highlight tabular-nums group-focus-visible:block ${dragging ? '' : 'hidden'}`}
          >
            {year + labelOffset}
          </span>
        </div>
      </div>
    </div>
  )
}
