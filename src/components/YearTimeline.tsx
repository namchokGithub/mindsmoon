import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import {
  addDays,
  addMonths,
  daysInMonth,
  isSameDate,
  MAX_YEAR,
  MIN_YEAR,
  toCalendarDate,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { getYearEvents, type EventKind } from '../astronomy/events'
import { describeEvent, formatDate, MONTH_NAMES } from '../format'
import { IconButton, ICONS } from './controls'
import { EventMark, rarestKind } from './EventMark'
import { useGlide } from './use-glide'

const MS_PER_DAY = 86_400_000
const MONTHS = Array.from({ length: 12 }, (_, i) => i + 1)
/** Where a month has a short tick. Its first day has a long one. */
const TICK_DAYS = [6, 11, 16, 21, 26]
/** A year of every event would be a row of marks without gaps. */
const MARKED: ReadonlySet<EventKind> = new Set(['new-moon', 'full-moon', 'lunar-eclipse'])

/** Whole days since the start of the year, in a calendar without clock changes. */
const dayIndex = ({ year, month, day }: CalendarDate) => (Date.UTC(year, month - 1, day) - Date.UTC(year, 0, 1)) / MS_PER_DAY
const markedEvents = ({ year, month, day }: CalendarDate) =>
  (getYearEvents(year).byDay.get(month * 100 + day) ?? []).filter(({ kind }) => MARKED.has(kind))

const placeLabel = (share: number) => ({ left: `${share * 100}%`, translate: `${-share * 100}%` })

interface GlidingProps {
  share: number
  year: number
  /** Null while a finger holds the marker. */
  glideSeconds: number | null
  children: (shown: number) => ReactNode
}

/** Runs along the year to a new share of it. When playback enters another year it comes in from the start. */
function Gliding({ share, year, glideSeconds, children }: GlidingProps) {
  const last = useRef({ year, passed: 0 })
  if (year !== last.current.year) {
    last.current = { year, passed: last.current.passed + (glideSeconds ? year - last.current.year : 0) }
  }
  const { passed } = last.current
  return children(Math.min(Math.max(useGlide(passed + share, glideSeconds) - passed, 0), 1))
}

interface YearTimelineProps {
  moment: Date
  /** Changes with the calendar and timezone, unlike the moment. */
  selected: CalendarDate
  /** Added to the year shown, for the Buddhist Era. */
  yearOffset: number
  /** Seconds between playback steps, or zero while paused. */
  glideSeconds: number
  onChange: (date: CalendarDate) => void
}

/** One year from January to December, with a day to pick at every point and the full and new moons above. */
export function YearTimeline({ moment, selected, yearOffset, glideSeconds, onChange }: YearTimelineProps) {
  const { year, month } = selected
  const days = daysInMonth(year, 2) + 337
  const ruler = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  /** The day under the mouse. */
  const [pointed, setPointed] = useState<CalendarDate | null>(null)

  /** Share of the year that has passed at an instant, by the clock on the wall. */
  const shareAt = (instant: Date) =>
    (dayIndex(toCalendarDate(instant)) + (instant.getHours() + instant.getMinutes() / 60) / 24) / days
  const share = shareAt(moment)
  const { long, short } = useMemo(() => {
    const tick = (tickMonth: number, day: number, length: number) =>
      `M${dayIndex({ year, month: tickMonth, day })} 0V${length}`
    return {
      long: `${MONTHS.map((each) => tick(each, 1, 10)).join('')}M${days} 0V10`,
      short: MONTHS.flatMap((each) => TICK_DAYS.map((day) => tick(each, day, 5))).join(''),
    }
  }, [year, days])
  const marks = [...getYearEvents(year).byDay.values()]
    .map((events) => events.filter(({ kind }) => MARKED.has(kind)))
    .filter((events) => events.length > 0)

  const moveTo = (next: CalendarDate) => {
    if (!isSameDate(next, selected)) onChange(next)
  }
  const dateAt = (event: PointerEvent): CalendarDate => {
    const { left, width } = ruler.current!.getBoundingClientRect()
    const index = Math.floor(((event.clientX - left) / width) * days)
    return addDays({ year, month: 1, day: 1 }, Math.min(Math.max(index, 0), days - 1))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const targets: Record<string, CalendarDate> = {
      ArrowLeft: addDays(selected, -1),
      ArrowDown: addDays(selected, -1),
      ArrowRight: addDays(selected, 1),
      ArrowUp: addDays(selected, 1),
      PageDown: addMonths(selected, -1),
      PageUp: addMonths(selected, 1),
      Home: { year, month: 1, day: 1 },
      End: { year, month: 12, day: 31 },
    }
    const target = targets[event.key]
    if (!target) return
    event.preventDefault()
    setPointed(null)
    moveTo(target)
  }

  const labelled = dragging || !pointed ? selected : pointed
  const labelShare = labelled === selected ? share : (dayIndex(labelled) + 0.5) / days
  const describeMarks = (date: CalendarDate) => markedEvents(date).map((event) => `, ${describeEvent(event)}`).join('')

  return (
    <div className="flex min-w-0 flex-1 items-center">
      <IconButton
        label="Previous year"
        icon={ICONS.previous}
        disabled={year === MIN_YEAR}
        onClick={() => onChange(withMonth(selected, year - 1, month))}
      />
      <span className="text-sm font-medium pocket:hidden">{year + yearOffset}</span>
      {/* Small screens have no room for the year, so the buttons stand at the two ends of it. */}
      <div className="flex pocket:order-last">
        <IconButton
          label="Next year"
          icon={ICONS.next}
          disabled={year === MAX_YEAR}
          onClick={() => onChange(withMonth(selected, year + 1, month))}
        />
      </div>
      <div
        role="slider"
        tabIndex={0}
        aria-label={`Day of ${year + yearOffset}`}
        aria-valuemin={1}
        aria-valuemax={days}
        aria-valuenow={dayIndex(selected) + 1}
        aria-valuetext={`${formatDate(selected)}${describeMarks(selected)}`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          setDragging(true)
          moveTo(dateAt(event))
        }}
        onPointerMove={(event) => {
          if (event.currentTarget.hasPointerCapture(event.pointerId)) moveTo(dateAt(event))
          else if (event.pointerType === 'mouse') setPointed(dateAt(event))
        }}
        onPointerLeave={() => setPointed(null)}
        onLostPointerCapture={() => setDragging(false)}
        className="group relative h-11 min-w-0 flex-1 cursor-ew-resize touch-pan-y rounded-md px-4 select-none pocket:px-2"
      >
        <div ref={ruler} aria-hidden="true" className="relative h-full text-xs text-secondary">
          <AnimatePresence initial={false}>
            <m.div
              key={year}
              className="absolute inset-0"
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              transition={{ duration: 0.3 }}
            >
              {marks.map((events) => (
                <span
                  key={events[0]!.time.getTime()}
                  style={{ left: `${shareAt(events[0]!.time) * 100}%` }}
                  className="absolute top-0.5 -translate-x-1/2 text-primary"
                >
                  <EventMark kind={rarestKind(events)} className="size-1.5 lg:size-2" />
                </span>
              ))}
            </m.div>
          </AnimatePresence>
          <svg
            viewBox={`0 0 ${days} 10`}
            preserveAspectRatio="none"
            className="absolute top-3.5 h-2.5 w-full overflow-visible stroke-secondary/60"
          >
            <path d={long} vectorEffect="non-scaling-stroke" strokeWidth="1" />
            <path d={short} vectorEffect="non-scaling-stroke" strokeWidth="1" className="max-lg:hidden" />
          </svg>
          {MONTHS.map((each) => (
            <span
              key={each}
              style={{ left: `${((dayIndex({ year, month: each, day: 1 }) + daysInMonth(year, each) / 2) / days) * 100}%` }}
              className={`absolute top-7 -translate-x-1/2 transition-colors duration-300 ${each === month ? 'text-highlight' : ''}`}
            >
              <span className="lg:hidden">{MONTH_NAMES[each - 1]![0]}</span>
              <span className="max-lg:hidden">{MONTH_NAMES[each - 1]!.slice(0, 3)}</span>
            </span>
          ))}
          {pointed && !dragging && (
            <div
              style={{ left: `${labelShare * 100}%` }}
              className="absolute top-3 h-4 w-px -translate-x-1/2 bg-secondary"
            />
          )}
          <Gliding share={share} year={year} glideSeconds={dragging ? null : glideSeconds}>
            {(shown) => (
              <>
                <div
                  style={{ left: `${shown * 100}%` }}
                  className="absolute top-1 h-6 w-0.5 -translate-x-1/2 rounded-full bg-accent"
                />
                <span
                  // Leans inward toward the ends, so that it never leaves the page.
                  style={placeLabel(labelled === selected ? shown : labelShare)}
                  className={`pointer-events-none absolute bottom-full mb-1 rounded-md bg-elevated px-2 py-1 text-sm font-medium whitespace-nowrap text-highlight group-focus-visible:block ${dragging || pointed ? '' : 'hidden'}`}
                >
                  {labelled.day} {MONTH_NAMES[labelled.month - 1]!.slice(0, 3)}
                  {describeMarks(labelled)}
                </span>
              </>
            )}
          </Gliding>
        </div>
      </div>
    </div>
  )
}
