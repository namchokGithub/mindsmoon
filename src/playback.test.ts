import { afterEach, beforeEach, expect, it } from 'vitest'
import { INTERVALS, momentOf, SPEEDS, startAt, travel, type Interval, type Journey } from './playback'

const originalTimezone = process.env.TZ
beforeEach(() => {
  process.env.TZ = 'Asia/Bangkok'
})
afterEach(() => {
  process.env.TZ = originalTimezone
})

function stops(origin: Date, interval: Interval, direction: 1 | -1, limit: number): Date[] {
  const moments: Date[] = []
  for (let journey: Journey | null = startAt(origin); (journey = travel(journey, interval, direction)) && moments.length < limit; ) {
    moments.push(momentOf(journey))
  }
  return moments
}

it('steps by hour, day, week and month and keeps the time of day', () => {
  const start = new Date(2026, 0, 31, 8, 28)
  expect(stops(start, 'hour', 1, 1)).toEqual([new Date(2026, 0, 31, 9, 28)])
  expect(stops(start, 'day', 1, 1)).toEqual([new Date(2026, 1, 1, 8, 28)])
  expect(stops(start, 'week', -1, 1)).toEqual([new Date(2026, 0, 24, 8, 28)])
})

it('returns to the last day of the month after a short month', () => {
  const days = stops(new Date(2026, 0, 31, 12), 'month', 1, 4).map((moment) => moment.getDate())
  expect(days).toEqual([28, 31, 30, 31])
})

it.each(INTERVALS)('stops at both ends of the range when stepping by %s', (interval) => {
  const forward = stops(new Date(2100, 9, 20, 12), interval, 1, 5000)
  const back = stops(new Date(1900, 2, 12, 12), interval, -1, 5000)
  expect(forward.length).toBeLessThan(5000)
  expect(back.length).toBeLessThan(5000)
  expect([forward.at(-1)!.getFullYear(), forward.at(-1)!.getMonth()]).toEqual([2100, 11])
  expect([back.at(-1)!.getFullYear(), back.at(-1)!.getMonth()]).toEqual([1900, 0])
})

it('turns back from where it is when the step size changes', () => {
  const week = travel(startAt(new Date(2026, 5, 1, 12)), 'week', 1)!
  expect(momentOf(travel(week, 'day', -1)!)).toEqual(new Date(2026, 5, 7, 12))
})

it('shifts the clock only on the day that skips it', () => {
  process.env.TZ = 'America/New_York'
  const clocks = stops(new Date(2026, 2, 6, 2, 28), 'day', 1, 3).map((moment) => [moment.getDate(), moment.getHours()])
  expect(clocks).toEqual([[7, 2], [8, 3], [9, 2]])
})

it('never flashes a full moon more than three times a second', () => {
  expect((Math.max(...SPEEDS) * 7) / 29.53).toBeLessThan(3)
})
