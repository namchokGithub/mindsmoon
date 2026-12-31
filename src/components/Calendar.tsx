import { AnimatePresence, useIsPresent } from 'motion/react'
import * as m from 'motion/react-m'
import { useEffect, useRef, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { addDays, addMonths, firstWeekday, isSameDate, type CalendarDate } from '../astronomy/calendar-date'
import { getYearEvents } from '../astronomy/events'
import { getMonthPhases } from '../astronomy/moon'
import { MONTH_NAMES } from '../format'
import { GLIDE_STEPS } from '../playback'
import { chartCell, DayButton } from './DayButton'

export type CalendarView = 'month' | 'year'

interface CalendarProps {
  view: CalendarView
  selected: CalendarDate
  today: CalendarDate
  /** Adds Thai lunar days and holy days. */
  thai: boolean
  /** Seconds between playback steps, or zero while paused. */
  glideSeconds: number
  onSelect: (date: CalendarDate) => void
}

const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
const DAYS = Array.from({ length: 31 }, (_, i) => i + 1)
const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

export function Calendar(props: CalendarProps) {
  return props.view === 'month' ? <MonthGrid {...props} /> : <YearChart {...props} />
}

const FADE_SECONDS = 0.3

const isWithinWeek = (from: CalendarDate, to: CalendarDate) =>
  Math.abs(Date.UTC(to.year, to.month - 1, to.day) - Date.UTC(from.year, from.month - 1, from.day)) <= 7 * 86_400_000

/**
 * One month gives way to the next in the same place, so that the page never shows an empty calendar.
 * Playback in fast steps of a month would only pile them up, so there the days change where they are.
 */
function MonthGrid(props: CalendarProps) {
  const { selected, glideSeconds } = props
  const last = useRef({ date: selected, page: 0 })
  const { date } = last.current
  if (date.year !== selected.year || date.month !== selected.month) {
    const rushed = glideSeconds > 0 && glideSeconds < FADE_SECONDS && !isWithinWeek(date, selected)
    last.current = { date: selected, page: last.current.page + Number(!rushed) }
  } else last.current.date = selected
  return (
    <div className="grid">
      <AnimatePresence>
        <MonthDays key={last.current.page} {...props} />
      </AnimatePresence>
    </div>
  )
}

function MonthDays({ selected, today, thai, glideSeconds, onSelect }: CalendarProps) {
  const { year, month, day } = selected
  const cell = firstWeekday(year, month) + day - 1
  const { byDay } = getYearEvents(year)
  return (
    <DayGrid
      label={`${MONTH_NAMES[month - 1]} ${year}`}
      className={`grid [grid-area:1/1] grid-cols-7 grid-rows-[1.25rem_repeat(6,4rem)] gap-(--gap) [--gap:0.25rem] pocket:[--gap:0rem] ${
        thai ? 'pocket:grid-rows-[1.25rem_repeat(6,3.75rem)]' : 'pocket:grid-rows-[1.25rem_repeat(6,2.875rem)]'
      }`}
      selected={selected}
      glideSeconds={glideSeconds}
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
      <SelectionRing
        column={cell % 7}
        row={Math.floor(cell / 7)}
        glideSeconds={glideSeconds}
        area="2 / 1 / 3 / 2"
        className="rounded-lg [translate:calc(var(--column)*(100%+var(--gap)))_calc(var(--row)*(100%+var(--gap)))]"
      />
    </DayGrid>
  )
}

function YearChart({ selected, today, thai, glideSeconds, onSelect }: CalendarProps) {
  const { byDay } = getYearEvents(selected.year)
  return (
    <DayGrid
      label={`${selected.year}`}
      className="year-chart"
      selected={selected}
      glideSeconds={glideSeconds}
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
          className={`self-center text-center text-xs md:text-left pocket:text-center transition-colors ${month === selected.month ? 'text-highlight' : 'text-secondary'}`}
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
          className={`self-center text-center text-xs transition-colors ${day === selected.day ? 'text-highlight' : 'text-secondary'}`}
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
      <SelectionRing
        column={selected.day - 1}
        row={selected.month - 1}
        glideSeconds={glideSeconds}
        area="2 / 2 / 3 / 3"
        // Narrow windows have the days going down.
        className="rounded-md [translate:calc(var(--row)*100%)_calc(var(--column)*100%)] md:[translate:calc(var(--column)*100%)_calc(var(--row)*100%)] pocket:[translate:calc(var(--row)*100%)_calc(var(--column)*100%)]"
      />
    </DayGrid>
  )
}

interface SelectionRingProps {
  /** Cells from the first day. */
  column: number
  row: number
  glideSeconds: number
  /** The cell of the first day. With an open end it would reach to the edge of the calendar. */
  area: string
  className: string
}

/** Marks the selected day. It slides along a row or a column, and fades over to a day anywhere else. */
function SelectionRing({ column, row, glideSeconds, area, className }: SelectionRingProps) {
  const last = useRef({ column, row, jumps: 0 })
  if (column !== last.current.column || row !== last.current.row) {
    const jumped = column !== last.current.column && row !== last.current.row
    last.current = { column, row, jumps: last.current.jumps + Number(jumped) }
  }
  // Short enough to rest on each day at a slow pace, instead of standing between two.
  const seconds = glideSeconds ? Math.min(glideSeconds * GLIDE_STEPS, 0.3) : 0.25
  return (
    <AnimatePresence initial={false}>
      <m.span
        key={last.current.jumps}
        aria-hidden="true"
        style={{ gridArea: area }}
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: Math.min(seconds, 0.2) }}
      >
        <span
          style={{ '--column': column, '--row': row, transition: `translate ${seconds}s ${glideSeconds ? 'linear' : 'ease-out'}` } as CSSProperties}
          className={`block size-full ring-2 ring-accent pocket:ring-inset motion-reduce:transition-none! ${className}`}
        />
      </m.span>
    </AnimatePresence>
  )
}

interface DayGridProps {
  label: string
  className: string
  selected: CalendarDate
  glideSeconds: number
  onSelect: (date: CalendarDate) => void
  /** Vertical arrow keys, whose meaning depends on the layout. */
  move: (key: string) => CalendarDate | undefined
  children: ReactNode
}

/** Set while an arrow key moves the selection, because changing month replaces the focused grid. */
let restoreFocus = false

function DayGrid({ label, className, selected, glideSeconds, onSelect, move, children }: DayGridProps) {
  const present = useIsPresent()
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
      // Its successor is already there.
      inert={!present}
      className={`relative ${className}`}
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      transition={{ duration: Math.min(glideSeconds || FADE_SECONDS, FADE_SECONDS) }}
    >
      {children}
    </m.div>
  )
}
