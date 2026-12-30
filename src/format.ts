import type { CalendarDate } from './astronomy/calendar-date'
import type { DayPhase } from './astronomy/moon'

// The interface is in English. A fixed locale also keeps years Gregorian, matching the selectors.
const LOCALE = 'en-GB'

export const MONTH_NAMES = Array.from({ length: 12 }, (_, month) =>
  new Intl.DateTimeFormat(LOCALE, { month: 'long', timeZone: 'UTC' }).format(Date.UTC(2000, month, 1)),
)

const weekday = new Intl.DateTimeFormat(LOCALE, { weekday: 'long', timeZone: 'UTC' })
const kilometres = new Intl.NumberFormat(LOCALE, { maximumSignificantDigits: 4 })

export function formatWeekday({ year, month, day }: CalendarDate): string {
  return weekday.format(Date.UTC(year, month - 1, day))
}

export function formatDate({ year, month, day }: CalendarDate): string {
  return `${day} ${MONTH_NAMES[month - 1]} ${year}`
}

export function formatInstantDate(instant: Date): string {
  return instant.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
}

export function formatInstantTime(instant: Date): string {
  return instant.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit' })
}

export function formatIllumination(fraction: number): string {
  return `${(fraction * 100).toFixed(1)}%`
}

/** Rounded to 100 km, because the calculation is only good to about 60 km. */
export function formatDistance(km: number): string {
  return `${kilometres.format(km)} km`
}

export function describeDay({ date, name, illumination }: DayPhase): string {
  return `${formatDate(date)}, ${name}, ${Math.round(illumination * 100)}% lit`
}
