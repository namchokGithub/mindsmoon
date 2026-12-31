import {
  addDays,
  addMonths,
  atSameClock,
  clampInstant,
  isSameDate,
  toCalendarDate,
} from './astronomy/calendar-date'

export const INTERVALS = ['hour', 'day', 'week', 'month'] as const
export type Interval = (typeof INTERVALS)[number]

/**
 * Steps per second. Eight weekly steps already run through two full moons a second, and more than
 * three flashes a second can harm people with photosensitive epilepsy.
 */
export const SPEEDS = [1, 2, 4, 8] as const
export type Speed = (typeof SPEEDS)[number]

/** How long a glide of playback lasts, in steps. Longer than one, so that it still moves when the next step comes. */
export const GLIDE_STEPS = 1.5

/**
 * A place in time, as whole steps from where the journey began. Counting from the origin keeps its
 * day and clock time, where stepping from the last stop would lose them for good at the first
 * short month or clock change.
 */
export interface Journey {
  readonly origin: Date
  readonly interval: Interval
  readonly steps: number
}

export const startAt = (origin: Date): Journey => ({ origin, interval: 'day', steps: 0 })

/** The moment a journey has reached, or null beyond the last whole month of the range. */
function locate({ origin, interval, steps }: Journey): Date | null {
  if (steps === 0) return clampInstant(origin)
  if (interval === 'hour') return clampInstant(new Date(origin.getTime() + steps * 3_600_000))
  const date = toCalendarDate(origin)
  if (interval !== 'month') return atSameClock(addDays(date, steps * (interval === 'week' ? 7 : 1)), origin)
  const moved = addMonths(date, steps)
  return isSameDate(moved, date) ? null : atSameClock(moved, origin)
}

/** Never null, because `travel` refuses the step that would leave the range. */
export const momentOf = (journey: Journey): Date => locate(journey) ?? clampInstant(journey.origin)

/** One step further, or null at the edge of the supported range. */
export function travel(journey: Journey, interval: Interval, direction: 1 | -1): Journey | null {
  const now = momentOf(journey)
  const from = journey.interval === interval ? journey : { origin: now, interval, steps: 0 }
  const next = { ...from, steps: from.steps + direction }
  const moment = locate(next)
  return moment && moment.getTime() !== now.getTime() ? next : null
}
