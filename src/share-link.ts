import { compareDates, daysInMonth, MAX_DATE, MIN_DATE, toCalendarDate, type CalendarDate } from './astronomy/calendar-date'

const pad = (value: number) => String(value).padStart(2, '0')

export function toIsoDate({ year, month, day }: CalendarDate): string {
  return `${year}-${pad(month)}-${pad(day)}`
}

/**
 * A link that reopens this moment. It carries the date and time on the clock, not the instant, so
 * someone in another timezone opens the same date. It never carries a location.
 */
export function formatShareLink(moment: Date, page: string): string {
  const url = new URL(page)
  url.hash = ''
  const time = `${pad(moment.getHours())}:${pad(moment.getMinutes())}`
  url.search = `?date=${toIsoDate(toCalendarDate(moment))}${time === '12:00' ? '' : `&time=${time}`}`
  return url.href
}

/** The moment in a link's query. Null when it names none, 'invalid' when it cannot be shown. */
export function parseShareLink(search: string): Date | 'invalid' | null {
  const query = new URLSearchParams(search)
  const date = query.get('date')
  if (date === null) return null
  const dateParts = /^(\d{4})-(\d{2})-(\d{2})$/.exec(date)
  const timeParts = /^(\d{2}):(\d{2})$/.exec(query.get('time') ?? '12:00')
  if (!dateParts || !timeParts) return 'invalid'
  const [year, month, day] = dateParts.slice(1).map(Number) as [number, number, number]
  const [hour, minute] = timeParts.slice(1).map(Number) as [number, number]
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(year, month) || hour > 23 || minute > 59) return 'invalid'
  if (compareDates({ year, month, day }, MIN_DATE) < 0 || compareDates({ year, month, day }, MAX_DATE) > 0) return 'invalid'
  return new Date(year, month - 1, day, hour, minute)
}
