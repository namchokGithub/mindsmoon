import { memo, type CSSProperties } from 'react'
import type { CalendarDate } from '../astronomy/calendar-date'
import type { LunarEvent } from '../astronomy/events'
import type { DayPhase } from '../astronomy/moon'
import { describeDay, describeEvent } from '../format'
import { formatThaiLunar, formatThaiLunarDay, toThaiLunar, type ThaiLunarDate } from '../thai/thai-lunar'
import { EventMark, rarestKind } from './EventMark'
import { MoonIcon } from './MoonIcon'

/** Position in the `year-chart` grid. Zero is the label row or column. */
export function chartCell(month: number, day: number): CSSProperties {
  return { '--month': month, '--day': day } as CSSProperties
}

interface DayButtonProps {
  phase: DayPhase
  events: readonly LunarEvent[] | undefined
  thai: boolean
  selected: boolean
  today: boolean
  variant: 'month' | 'year'
  onSelect: (date: CalendarDate) => void
}

function describe(phase: DayPhase, events: readonly LunarEvent[], lunar: ThaiLunarDate | null): string {
  // The day's name already says which principal phase falls on it.
  const names = events.map(describeEvent).filter((name) => name !== phase.name)
  const thai = lunar ? [formatThaiLunar(lunar), lunar.festival ?? (lunar.holyDay ? 'Holy day' : null)] : []
  return [describeDay(phase), ...names, ...thai].filter(Boolean).join(', ')
}

export const DayButton = memo(function DayButton({ phase, events = [], thai, selected, today, variant, onSelect }: DayButtonProps) {
  const { date, illumination, waxing } = phase
  const lunar = thai ? toThaiLunar(date) : null
  // The ring of the selected day belongs to the calendar, where it moves from day to day.
  const hover = selected ? '' : 'hover:bg-elevated'
  return (
    <button
      type="button"
      aria-label={describe(phase, events, lunar)}
      aria-pressed={selected}
      aria-current={today ? 'date' : undefined}
      tabIndex={selected ? 0 : -1}
      onClick={() => onSelect(date)}
      style={variant === 'year' ? chartCell(date.month, date.day) : undefined}
      className={
        variant === 'month'
          ? `flex flex-col items-center rounded-lg max-lg:after:hidden tooltip-end transition-colors ${thai ? 'gap-0.5 py-1' : 'gap-1 py-1.5 pocket:gap-0.5 pocket:py-1'} ${hover}`
          : `grid place-items-center rounded-md max-md:after:hidden pocket:after:hidden ${date.day > 15 ? 'tooltip-end' : 'tooltip'} transition-colors ${hover} ${today && !selected ? 'ring-1 ring-primary' : ''}`
      }
    >
      <MoonIcon
        illumination={illumination}
        waxing={waxing}
        textured={variant === 'month'}
        className={variant === 'year' ? 'size-4' : thai ? 'size-6' : 'size-8 pocket:size-6'}
      />
      {events.length > 0 && (
        <EventMark
          kind={rarestKind(events)}
          className={`absolute text-highlight ${variant === 'month' ? 'top-0.5 right-0.5 size-2.5' : 'top-0 right-0 size-2'}`}
        />
      )}
      {variant === 'month' && (
        <span
          className={`px-1 text-xs transition-colors ${
            today ? 'border-b-2 border-primary font-semibold text-highlight' : selected ? 'text-highlight' : 'text-secondary'
          }`}
        >
          {date.day}
        </span>
      )}
      {variant === 'month' && lunar && (
        <span
          lang="th"
          className={`text-2xs leading-tight whitespace-nowrap ${lunar.holyDay ? 'font-semibold text-highlight underline decoration-2 underline-offset-2' : 'text-secondary'}`}
        >
          {formatThaiLunarDay(lunar)}
        </span>
      )}
    </button>
  )
})
