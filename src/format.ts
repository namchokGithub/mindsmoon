import type { CalendarDate } from './astronomy/calendar-date'
import type { EclipseType, EventKind, LunarEvent } from './astronomy/events'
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

/** The Buddhist Era year. Until 1941 the Thai year began on 1 April. */
export function toBuddhistYear({ year, month }: Pick<CalendarDate, 'year' | 'month'>): number {
  return year + (year < 1941 && month < 4 ? 542 : 543)
}

export function formatInstantDate(instant: Date): string {
  return instant.toLocaleDateString(LOCALE, { day: 'numeric', month: 'short', year: 'numeric' })
}

/** Clock time in the browser timezone, or in another one. */
export function formatInstantTime(instant: Date, timeZone?: string): string {
  return instant.toLocaleTimeString(LOCALE, { hour: '2-digit', minute: '2-digit', timeZone })
}

/** For example New York, from America/New_York. */
export function formatTimeZone(timeZone: string): string {
  return timeZone.replaceAll('_', ' ')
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

const EVENT_NAMES: Record<EventKind, string> = {
  'new-moon': 'New moon',
  'first-quarter': 'First quarter',
  'full-moon': 'Full moon',
  'last-quarter': 'Last quarter',
  'lunar-eclipse': 'Lunar eclipse',
  perigee: 'Perigee',
  apogee: 'Apogee',
  supermoon: 'Supermoon',
  micromoon: 'Micromoon',
}

export const describeEclipse = (type: EclipseType) => `${type[0]!.toUpperCase()}${type.slice(1)} lunar eclipse`

export function describeEvent(event: LunarEvent): string {
  return event.kind === 'lunar-eclipse' ? describeEclipse(event.eclipse) : EVENT_NAMES[event.kind]
}

/** Degrees and minutes, such as 14°05′. Rounds down, so that 29°59.9′ does not read as the next sign. */
export function formatAngle(degrees: number): string {
  const minutes = Math.floor(Math.abs(degrees) * 60)
  return `${degrees < 0 && minutes > 0 ? '−' : ''}${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′`
}

/** For example 1 h 23 min. */
export function formatDuration(minutes: number): string {
  const whole = Math.round(minutes)
  return whole < 60 ? `${whole} min` : `${Math.floor(whole / 60)} h ${whole % 60} min`
}
