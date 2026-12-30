import { memo, type CSSProperties } from 'react'
import type { CalendarDate } from '../astronomy/calendar-date'
import type { DayPhase } from '../astronomy/moon'
import { describeDay } from '../format'
import { MoonIcon } from './MoonIcon'

/** Position in the `year-chart` grid. Zero is the label row or column. */
export function chartCell(month: number, day: number): CSSProperties {
  return { '--month': month, '--day': day } as CSSProperties
}

interface DayButtonProps {
  phase: DayPhase
  selected: boolean
  today: boolean
  variant: 'month' | 'year'
  onSelect: (date: CalendarDate) => void
}

export const DayButton = memo(function DayButton({ phase, selected, today, variant, onSelect }: DayButtonProps) {
  const { date, illumination, waxing } = phase
  const ring = selected ? 'ring-2 ring-accent' : 'hover:bg-elevated'
  return (
    <button
      type="button"
      aria-label={describeDay(phase)}
      aria-pressed={selected}
      aria-current={today ? 'date' : undefined}
      tabIndex={selected ? 0 : -1}
      title={variant === 'year' ? describeDay(phase) : undefined}
      onClick={() => onSelect(date)}
      style={variant === 'year' ? chartCell(date.month, date.day) : undefined}
      className={
        variant === 'month'
          ? `flex flex-col items-center gap-1 rounded-lg py-1.5 transition-colors ${ring}`
          : `grid place-items-center rounded-md transition-colors ${ring} ${today && !selected ? 'ring-1 ring-primary' : ''}`
      }
    >
      <MoonIcon
        illumination={illumination}
        waxing={waxing}
        textured={variant === 'month'}
        className={variant === 'month' ? 'size-8' : 'size-4'}
      />
      {variant === 'month' && (
        <span
          className={`px-1 text-xs tabular-nums ${
            today ? 'border-b-2 border-primary font-bold text-highlight' : selected ? 'text-highlight' : 'text-secondary'
          }`}
        >
          {date.day}
        </span>
      )}
    </button>
  )
})
