import type { CalendarDate } from './calendar-date'

/** IANA name of the browser timezone. */
export const localTimeZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

/** Milliseconds that a timezone's clocks are ahead of UTC. An absent zone means the browser's. */
function offsetAt(instant: number, timeZone: string | undefined): number {
  const parts = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
    second: 'numeric',
  }).formatToParts(instant)
  const read = (type: string) => Number(parts.find((part) => part.type === type)!.value)
  const clock = Date.UTC(read('year'), read('month') - 1, read('day'), read('hour'), read('minute'), read('second'))
  return clock - Math.floor(instant / 1000) * 1000
}

/** The civil date that a timezone's clocks show at an instant. */
export function toZonedDate(instant: Date, timeZone?: string): CalendarDate {
  const clock = new Date(instant.getTime() + offsetAt(instant.getTime(), timeZone))
  return { year: clock.getUTCFullYear(), month: clock.getUTCMonth() + 1, day: clock.getUTCDate() }
}

/** The instant at which a civil date begins in a timezone. */
export function startOfZonedDay({ year, month, day }: CalendarDate, timeZone?: string): Date {
  const clock = Date.UTC(year, month - 1, day)
  const guess = clock - offsetAt(clock, timeZone)
  // The offset can change between the guess and the answer, on days when clocks move.
  const start = clock - offsetAt(guess, timeZone)
  // Where clocks skip midnight, the day begins at the skip, measured with the offset before it.
  const skipped = toZonedDate(new Date(start), timeZone).day !== new Date(clock).getUTCDate()
  return new Date(skipped ? clock - offsetAt(start, timeZone) : start)
}
