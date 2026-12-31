import * as m from 'motion/react-m'
import { useEffect, useRef, type KeyboardEvent, type ReactNode } from 'react'
import { addDays, addMonths, firstWeekday, isSameDate, type CalendarDate } from '../astronomy/calendar-date'
import { getYearEvents } from '../astronomy/events'
import { getMonthPhases } from '../astronomy/moon'
import { MONTH_NAMES } from '../format'
import { chartCell, DayButton } from './DayButton'

export type CalendarView = 'month' | 'year'

interface CalendarProps {
  view: CalendarView
  selected: CalendarDate
  today: CalendarDate
  /** Adds Thai lunar days and holy days. */
  thai: boolean
  /** Skips the fade between months, which would flicker during playback. */
  playing: boolean
  onSelect: (date: CalendarDate) => void
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function Calendar(props: CalendarProps) {
  return props.view === 'month' ? <MonthGrid {...props} /> : <YearChart {...props} />
}

function MonthGrid({ selected, today, thai, playing, onSelect }: CalendarProps) {
  const { year, month } = selected
  const { byDay } = getYearEvents(year)
  return (
    <DayGrid
      key={`${year}-${month}`}
      label={`${MONTH_NAMES[month - 1]} ${year}`}
      className={`grid grid-cols-7 grid-rows-[1.25rem_repeat(6,4rem)] gap-1 pocket:gap-0 ${
        thai ? 'pocket:grid-rows-[1.25rem_repeat(6,3.75rem)]' : 'pocket:grid-rows-[1.25rem_repeat(6,2.875rem)]'
      }`}
      selected={selected}
      fade={!playing}
      onSelect={onSelect}
      move={(key) =>
        key === 'ArrowUp' ? addDays(selected, -7) : key === 'ArrowDown' ? addDays(selected, 7) : undefined
      }
    >
      {WEEKDAYS.map((name) => (
        <span key={name} aria-hidden="true" className="text-center text-xs text-secondary">
          {name}
        </span>
      ))}
      {Array.from({ length: firstWeekday(year, month) }, (_, i) => (
        <span key={i} />
      ))}
      {getMonthPhases(year, month).map((phase) => (
        <DayButton
          key={phase.date.day}
          phase={phase}
          events={byDay.get(month * 100 + phase.date.day)}
          thai={thai}
          variant="month"
          selected={isSameDate(phase.date, selected)}
          today={isSameDate(phase.date, today)}
          onSelect={onSelect}
        />
      ))}
    </DayGrid>
  )
}

function YearChart({ selected, today, thai, playing, onSelect }: CalendarProps) {
  const { byDay } = getYearEvents(selected.year)
  return (
    <DayGrid
      label={`${selected.year}`}
      className="year-chart"
      selected={selected}
      fade={!playing}
      onSelect={onSelect}
      move={(key) =>
        key === 'ArrowUp' ? addMonths(selected, -1) : key === 'ArrowDown' ? addMonths(selected, 1) : undefined
      }
    >
      {MONTHS.map((month) => (
        <span
          key={month}
          aria-hidden="true"
          style={chartCell(month, 0)}
          className={`self-center text-center text-xs md:text-left pocket:text-center ${month === selected.month ? 'text-highlight' : 'text-secondary'}`}
        >
          <span className="md:hidden pocket:inline">{MONTH_NAMES[month - 1]![0]}</span>
          <span className="max-md:hidden pocket:hidden">{MONTH_NAMES[month - 1]!.slice(0, 3)}</span>
        </span>
      ))}
      {DAYS.map((day) => (
        <span
          key={day}
          aria-hidden="true"
          style={chartCell(0, day)}
          className={`self-center text-center text-xs ${day === selected.day ? 'text-highlight' : 'text-secondary'}`}
        >
          {day}
        </span>
      ))}
      {MONTHS.flatMap((month) =>
        getMonthPhases(selected.year, month).map((phase) => (
          <DayButton
            key={`${month}-${phase.date.day}`}
            phase={phase}
            events={byDay.get(month * 100 + phase.date.day)}
            thai={thai}
            variant="year"
            selected={isSameDate(phase.date, selected)}
            today={isSameDate(phase.date, today)}
            onSelect={onSelect}
          />
        )),
      )}
    </DayGrid>
  )
}

interface DayGridProps {
  label: string
  className: string
  selected: CalendarDate
  fade: boolean
  onSelect: (date: CalendarDate) => void
  /** Vertical arrow keys, whose meaning depends on the layout. */
  move: (key: string) => CalendarDate | undefined
  children: ReactNode
}

/** Set while an arrow key moves the selection, because changing month replaces the focused grid. */
let restoreFocus = false

function DayGrid({ label, className, selected, fade, onSelect, move, children }: DayGridProps) {
  const grid = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!restoreFocus) return
    restoreFocus = false
    grid.current?.querySelector<HTMLElement>('[aria-pressed="true"]')?.focus()
  }, [selected])

  const onKeyDown = (event: KeyboardEvent) => {
    const next =
      event.key === 'ArrowLeft'
        ? addDays(selected, -1)
        : event.key === 'ArrowRight'
          ? addDays(selected, 1)
          : move(event.key)
    if (!next) return
    event.preventDefault()
    if (isSameDate(next, selected)) return
    restoreFocus = true
    onSelect(next)
  }

  return (
    <m.div
      ref={grid}
      role="group"
      aria-label={label}
      onKeyDown={onKeyDown}
      className={className}
      initial={fade && { opacity: 0 }}
      animate={{ opacity: 1 }}
      transition={{ duration: 0.3 }}
    >
      {children}
    </m.div>
  )
}
