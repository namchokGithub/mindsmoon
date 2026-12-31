import * as m from 'motion/react-m'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import {
  addDays,
  daysInMonth,
  firstWeekday,
  isSameDate,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { MONTH_NAMES, toBuddhistYear } from '../format'
import { Icon, ICONS } from './controls'

const SHORT_MONTHS = MONTH_NAMES.map((name) => name.slice(0, 3))
const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa']

type PickerView = 'days' | 'months' | 'years'

interface UnifiedDatePickerProps {
  label: string
  value: CalendarDate
  minYear: number
  maxYear: number
  /** Lists years in the Buddhist Era. */
  thai: boolean
  /** Anchors the popover to avoid overflowing the left or right edge of the dialog. */
  align?: 'start' | 'end'
  onChange: (date: CalendarDate) => void
}

function clampDate(date: CalendarDate, minYear: number, maxYear: number): CalendarDate {
  if (date.year < minYear) return { year: minYear, month: 1, day: 1 }
  if (date.year > maxYear) return { year: maxYear, month: 12, day: 31 }
  return date
}

/**
 * Single-trigger date picker with inline day grid, 3x4 abbreviated month grid, and year grid.
 * Stays within its dialog bounds and supports full keyboard navigation.
 */
export function UnifiedDatePicker({
  label,
  value,
  minYear,
  maxYear,
  thai,
  align = 'start',
  onChange,
}: UnifiedDatePickerProps) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const popover = useRef<HTMLDivElement>(null)
  const yearList = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)
  const [view, setView] = useState<PickerView>('days')
  const [viewYear, setViewYear] = useState(value.year)
  const [viewMonth, setViewMonth] = useState(value.month)

  // Keep the visible calendar synced when the date changes externally (e.g. Swap Dates).
  useEffect(() => {
    setViewYear(value.year)
    setViewMonth(value.month)
  }, [value.year, value.month])

  useEffect(() => {
    if (!open) return
    const closeOutside = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) {
        setOpen(false)
        setView('days')
      }
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  useEffect(() => {
    if (!open || view !== 'years') return
    const box = yearList.current
    const selected = box?.querySelector<HTMLElement>('[aria-pressed="true"]')
    if (box && selected) {
      box.scrollTop = selected.offsetTop - (box.clientHeight - selected.offsetHeight) / 2
    }
  }, [open, view])

  // In a low sheet of a phone the calendar would open below its edge.
  useEffect(() => {
    if (open) popover.current!.scrollIntoView({ block: 'nearest' })
  }, [open])

  const close = (refocus = false) => {
    setOpen(false)
    setView('days')
    if (refocus) trigger.current?.focus()
  }

  const displayYear = (year: number, month: number) => (thai ? toBuddhistYear({ year, month }) : year)
  const formattedTrigger = `${value.day} ${SHORT_MONTHS[value.month - 1]} ${displayYear(value.year, value.month)}`

  const canPrevMonth = viewYear > minYear || viewMonth > 1
  const canNextMonth = viewYear < maxYear || viewMonth < 12

  const stepMonth = (delta: number) => {
    let nextMonth = viewMonth + delta
    let nextYear = viewYear
    if (nextMonth < 1) {
      nextMonth = 12
      nextYear -= 1
    } else if (nextMonth > 12) {
      nextMonth = 1
      nextYear += 1
    }
    if (nextYear < minYear || nextYear > maxYear) return
    setViewYear(nextYear)
    setViewMonth(nextMonth)
  }

  const handlePopoverKeyDown = (event: KeyboardEvent) => {
    if (event.key === 'Escape') {
      event.preventDefault()
      event.stopPropagation()
      close(true)
    }
  }

  const handleDayKeyDown = (event: KeyboardEvent, day: number) => {
    const current: CalendarDate = { year: viewYear, month: viewMonth, day }
    let next: CalendarDate | null = null
    if (event.key === 'ArrowLeft') next = addDays(current, -1)
    else if (event.key === 'ArrowRight') next = addDays(current, 1)
    else if (event.key === 'ArrowUp') next = addDays(current, -7)
    else if (event.key === 'ArrowDown') next = addDays(current, 7)
    else if (event.key === 'Home') next = { year: viewYear, month: viewMonth, day: 1 }
    else if (event.key === 'End') next = { year: viewYear, month: viewMonth, day: daysInMonth(viewYear, viewMonth) }
    else if (event.key === 'PageUp') {
      event.preventDefault()
      stepMonth(-1)
      return
    } else if (event.key === 'PageDown') {
      event.preventDefault()
      stepMonth(1)
      return
    }
    if (!next) return
    event.preventDefault()
    const clamped = clampDate(next, minYear, maxYear)
    setViewYear(clamped.year)
    setViewMonth(clamped.month)
    onChange(clamped)
    requestAnimationFrame(() => {
      root.current
        ?.querySelector<HTMLButtonElement>(`[data-day="${clamped.year}-${clamped.month}-${clamped.day}"]`)
        ?.focus()
    })
  }

  const handleMonthKeyDown = (event: KeyboardEvent, monthIndex: number) => {
    let target = monthIndex
    if (event.key === 'ArrowLeft') target -= 1
    else if (event.key === 'ArrowRight') target += 1
    else if (event.key === 'ArrowUp') target -= 3
    else if (event.key === 'ArrowDown') target += 3
    else if (event.key === 'Home') target = 0
    else if (event.key === 'End') target = 11
    else return
    event.preventDefault()
    if (target < 0 || target > 11) return
    root.current?.querySelector<HTMLButtonElement>(`[data-month="${target + 1}"]`)?.focus()
  }

  const handleYearKeyDown = (event: KeyboardEvent, year: number) => {
    let target = year
    if (event.key === 'ArrowLeft') target -= 1
    else if (event.key === 'ArrowRight') target += 1
    else if (event.key === 'ArrowUp') target -= 4
    else if (event.key === 'ArrowDown') target += 4
    else if (event.key === 'Home') target = minYear
    else if (event.key === 'End') target = maxYear
    else return
    event.preventDefault()
    if (target < minYear || target > maxYear) return
    root.current?.querySelector<HTMLButtonElement>(`[data-year="${target}"]`)?.focus()
  }

  const totalDays = daysInMonth(viewYear, viewMonth)
  const leadingBlanks = firstWeekday(viewYear, viewMonth)
  const years = Array.from({ length: maxYear - minYear + 1 }, (_, i) => minYear + i)

  return (
    <div ref={root} className="relative min-w-0">
      <button
        ref={trigger}
        type="button"
        aria-label={`${label}: ${formattedTrigger}`}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => {
          setOpen((was) => !was)
          setView('days')
        }}
        className={`flex h-9 w-full min-w-0 items-center pocket:h-11 justify-between gap-2 rounded-lg border px-2.5 text-sm font-medium transition-colors max-[22.5rem]:px-1.5 max-[22.5rem]:text-xs ${
          open
            ? 'border-accent bg-elevated text-highlight'
            : 'border-border/80 bg-elevated/40 text-highlight hover:border-border hover:bg-elevated'
        }`}
      >
        <span className="truncate">{formattedTrigger}</span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`size-3.5 shrink-0 fill-none stroke-secondary transition-transform max-[22.5rem]:hidden ${open ? 'rotate-180' : ''}`}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>

      {open && (
        <m.div
          ref={popover}
          id={id}
          role="dialog"
          aria-label={label}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          onKeyDown={handlePopoverKeyDown}
          className={`absolute top-11 z-30 w-[min(17.5rem,calc(100vw-2.5rem))] rounded-xl border border-border bg-surface p-3 shadow-lg shadow-background/60 pocket:top-12 pocket:w-[min(21rem,calc(100vw-1rem))] pocket:p-1 ${
            align === 'end' ? 'right-0 pocket:-right-3' : 'left-0 pocket:-left-3'
          }`}
        >
          <div className="mb-2.5 flex items-center justify-between gap-1">
            <button
              type="button"
              aria-label="Previous month"
              disabled={view !== 'days' || !canPrevMonth}
              onClick={() => stepMonth(-1)}
              className="grid size-8 shrink-0 place-items-center rounded-lg pocket:size-11 text-primary transition-colors hover:bg-elevated hover:text-highlight disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Icon path={ICONS.previous} />
            </button>
            <div className="flex min-w-0 items-center gap-1">
              <button
                type="button"
                aria-pressed={view === 'months'}
                onClick={() => setView((v) => (v === 'months' ? 'days' : 'months'))}
                className={`h-8 rounded-lg px-2 text-sm pocket:h-11 pocket:min-w-11 font-medium transition-colors ${
                  view === 'months'
                    ? 'bg-elevated text-highlight ring-1 ring-accent'
                    : 'text-highlight hover:bg-elevated'
                }`}
              >
                {SHORT_MONTHS[viewMonth - 1]}
              </button>
              <button
                type="button"
                aria-pressed={view === 'years'}
                onClick={() => setView((v) => (v === 'years' ? 'days' : 'years'))}
                className={`h-8 rounded-lg px-2 text-sm pocket:h-11 pocket:min-w-11 font-medium transition-colors ${
                  view === 'years'
                    ? 'bg-elevated text-highlight ring-1 ring-accent'
                    : 'text-highlight hover:bg-elevated'
                }`}
              >
                {displayYear(viewYear, viewMonth)}
              </button>
            </div>
            <button
              type="button"
              aria-label="Next month"
              disabled={view !== 'days' || !canNextMonth}
              onClick={() => stepMonth(1)}
              className="grid size-8 shrink-0 place-items-center rounded-lg pocket:size-11 text-primary transition-colors hover:bg-elevated hover:text-highlight disabled:cursor-default disabled:opacity-30 disabled:hover:bg-transparent"
            >
              <Icon path={ICONS.next} />
            </button>
          </div>

          {view === 'days' && (
            <div role="grid" aria-label={`${MONTH_NAMES[viewMonth - 1]} ${displayYear(viewYear, viewMonth)}`}>
              <div className="mb-1 grid grid-cols-7 text-center text-2xs font-medium text-secondary">
                {WEEKDAYS.map((dayName) => (
                  <span key={dayName} aria-hidden="true" className="py-1">
                    {dayName}
                  </span>
                ))}
              </div>
              <div className="grid grid-cols-7 grid-rows-6 gap-0.5 pocket:gap-0">
                {Array.from({ length: leadingBlanks }, (_, i) => (
                  <span key={`blank-${i}`} aria-hidden="true" />
                ))}
                {Array.from({ length: totalDays }, (_, i) => {
                  const day = i + 1
                  const candidate: CalendarDate = { year: viewYear, month: viewMonth, day }
                  const isSelected = isSameDate(candidate, value)
                  return (
                    <button
                      key={day}
                      type="button"
                      data-day={`${viewYear}-${viewMonth}-${day}`}
                      aria-pressed={isSelected}
                      onClick={() => {
                        onChange(candidate)
                        close(true)
                      }}
                      onKeyDown={(event) => handleDayKeyDown(event, day)}
                      className={`grid h-8 place-items-center rounded-lg text-xs pocket:h-11 pocket:text-sm transition-colors ${
                        isSelected
                          ? 'bg-accent font-medium text-highlight'
                          : 'text-primary hover:bg-elevated hover:text-highlight'
                      }`}
                    >
                      {day}
                    </button>
                  )
                })}
              </div>
            </div>
          )}

          {view === 'months' && (
            <div role="group" aria-label="Months" className="grid grid-cols-3 gap-1.5">
              {SHORT_MONTHS.map((shortName, index) => {
                const month = index + 1
                const isSelected = viewMonth === month
                return (
                  <button
                    key={shortName}
                    type="button"
                    data-month={month}
                    aria-label={MONTH_NAMES[index]}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setViewMonth(month)
                      onChange(withMonth(value, viewYear, month))
                      setView('days')
                    }}
                    onKeyDown={(event) => handleMonthKeyDown(event, index)}
                    className={`grid h-9 place-items-center rounded-lg text-sm pocket:h-11 font-medium transition-colors ${
                      isSelected
                        ? 'bg-accent text-highlight'
                        : 'text-primary hover:bg-elevated hover:text-highlight'
                    }`}
                  >
                    {shortName}
                  </button>
                )
              })}
            </div>
          )}

          {view === 'years' && (
            <div
              ref={yearList}
              role="group"
              aria-label={thai ? 'Years, Buddhist Era' : 'Years'}
              className="grid max-h-52 grid-cols-4 gap-1 overflow-y-auto overscroll-contain pr-0.5"
            >
              {years.map((year) => {
                const isSelected = viewYear === year
                return (
                  <button
                    key={year}
                    type="button"
                    data-year={year}
                    aria-pressed={isSelected}
                    onClick={() => {
                      setViewYear(year)
                      onChange(withMonth(value, year, viewMonth))
                      setView('days')
                    }}
                    onKeyDown={(event) => handleYearKeyDown(event, year)}
                    className={`grid h-8 place-items-center rounded-lg text-xs pocket:h-11 pocket:text-sm font-medium transition-colors ${
                      isSelected
                        ? 'bg-accent text-highlight'
                        : 'text-primary hover:bg-elevated hover:text-highlight'
                    }`}
                  >
                    {displayYear(year, viewMonth)}
                  </button>
                )
              })}
            </div>
          )}
        </m.div>
      )}
    </div>
  )
}
