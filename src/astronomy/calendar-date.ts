/** A civil date with no time or timezone. Months run 1 to 12. */
export interface CalendarDate {
  readonly year: number
  readonly month: number
  readonly day: number
}

export const MIN_YEAR = 1998
export const MAX_YEAR = 2100
export const MIN_DATE: CalendarDate = { year: MIN_YEAR, month: 1, day: 1 }
export const MAX_DATE: CalendarDate = { year: MAX_YEAR, month: 12, day: 31 }

export function daysInMonth(year: number, month: number): number {
  return new Date(Date.UTC(year, month, 0)).getUTCDate()
}

export function compareDates(a: CalendarDate, b: CalendarDate): number {
  return a.year - b.year || a.month - b.month || a.day - b.day
}

export function isSameDate(a: CalendarDate, b: CalendarDate): boolean {
  return compareDates(a, b) === 0
}

export function clampDate(date: CalendarDate): CalendarDate {
  if (compareDates(date, MIN_DATE) < 0) return MIN_DATE
  if (compareDates(date, MAX_DATE) > 0) return MAX_DATE
  return date
}

/** Moves by whole days, stopping at the supported range. */
export function addDays(date: CalendarDate, days: number): CalendarDate {
  const moved = new Date(Date.UTC(date.year, date.month - 1, date.day + days))
  return clampDate({
    year: moved.getUTCFullYear(),
    month: moved.getUTCMonth() + 1,
    day: moved.getUTCDate(),
  })
}

/** Moves to another month, keeping the day where that month has it. */
export function withMonth(date: CalendarDate, year: number, month: number): CalendarDate {
  return { year, month, day: Math.min(date.day, daysInMonth(year, month)) }
}

/** Moves by whole months. Returns the same date when the target month is out of range. */
export function addMonths(date: CalendarDate, months: number): CalendarDate {
  const index = date.year * 12 + (date.month - 1) + months
  const year = Math.floor(index / 12)
  if (year < MIN_YEAR || year > MAX_YEAR) return date
  return withMonth(date, year, (index % 12) + 1)
}

/** Weekday of the first of the month, 0 for Sunday. */
export function firstWeekday(year: number, month: number): number {
  return new Date(Date.UTC(year, month - 1, 1)).getUTCDay()
}

/** The instant at which the browser timezone reads this date and hour. */
export function localInstant(date: CalendarDate, hour: number): Date {
  return new Date(date.year, date.month - 1, date.day, hour)
}

export function toCalendarDate(instant: Date): CalendarDate {
  return {
    year: instant.getFullYear(),
    month: instant.getMonth() + 1,
    day: instant.getDate(),
  }
}

/** The instant at which another date reads the same clock time. */
export function atSameClock(date: CalendarDate, instant: Date): Date {
  return new Date(date.year, date.month - 1, date.day, instant.getHours(), instant.getMinutes(), instant.getSeconds())
}

/** The supported range as instants, from the first to the last minute in the browser timezone. */
export const minInstant = () => localInstant(MIN_DATE, 0)
export const maxInstant = () => new Date(MAX_YEAR, 11, 31, 23, 59)

export function clampInstant(instant: Date): Date {
  if (instant < minInstant()) return minInstant()
  if (instant > maxInstant()) return maxInstant()
  return instant
}
