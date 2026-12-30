import { expect, it } from 'vitest'
import { formatAngle, formatDuration, toBuddhistYear } from './format'

it('counts Buddhist years from 1 April until the 1941 reform', () => {
  expect(toBuddhistYear({ year: 2026, month: 1 })).toBe(2569)
  expect(toBuddhistYear({ year: 1941, month: 1 })).toBe(2484)
  // 24 June 1932 is known in Thailand as 2475, and 1 January 1940 still belonged to 2482.
  expect(toBuddhistYear({ year: 1932, month: 6 })).toBe(2475)
  expect(toBuddhistYear({ year: 1940, month: 1 })).toBe(2482)
})

it('writes angles without rounding up into the next sign', () => {
  expect(formatAngle(14.0999)).toBe('14°05′')
  expect(formatAngle(29.9999)).toBe('29°59′')
  expect(formatAngle(-5.5)).toBe('−5°30′')
  expect(formatAngle(-0.001)).toBe('0°00′')
})

it('writes durations in hours and minutes', () => {
  expect(formatDuration(58.4)).toBe('58 min')
  expect(formatDuration(59.7)).toBe('1 h 0 min')
  expect(formatDuration(338.6)).toBe('5 h 39 min')
})
