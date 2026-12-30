import { MAX_YEAR, MIN_YEAR } from '../astronomy/calendar-date'

const SPAN = MAX_YEAR - MIN_YEAR
const YEARS = Array.from({ length: SPAN + 1 }, (_, i) => MIN_YEAR + i)
const DECADES = YEARS.filter((year) => year % 10 === 0)
const RULER = YEARS.map((year) => `M${year - MIN_YEAR} 0V${year % 10 === 0 ? 10 : 5}`).join('')

interface YearTimelineProps {
  year: number
  onChange: (year: number) => void
}

export function YearTimeline({ year, onChange }: YearTimelineProps) {
  return (
    <div className="relative mr-2.5 h-11 min-w-0 flex-1">
      {/* Inset by half the needle width, which is where a range input puts its ends. */}
      <div aria-hidden="true" className="absolute inset-x-1.5 top-3 text-xs text-secondary">
        <svg viewBox={`0 0 ${SPAN} 10`} preserveAspectRatio="none" className="h-2.5 w-full overflow-visible stroke-secondary/60">
          <path d={RULER} vectorEffect="non-scaling-stroke" strokeWidth="1" />
        </svg>
        {DECADES.map((decade) => (
          <span
            key={decade}
            style={{ left: `${((decade - MIN_YEAR) / SPAN) * 100}%` }}
            className={`absolute top-4 -translate-x-1/2 tabular-nums ${decade % 20 === 0 ? '' : 'max-md:hidden'}`}
          >
            {decade}
          </span>
        ))}
      </div>
      <input
        type="range"
        aria-label="Year"
        min={MIN_YEAR}
        max={MAX_YEAR}
        value={year}
        onChange={(event) => onChange(Number(event.target.value))}
        className="year-slider absolute inset-0 size-full cursor-ew-resize"
      />
    </div>
  )
}
