import { describe, expect, it } from 'vitest'
import { addDays, addMonths, clampDate, daysInMonth, firstWeekday, MAX_DATE, MIN_DATE, withMonth } from './calendar-date'

const date = (year: number, month: number, day: number) => ({ year, month, day })

describe('leap years', () => {
  it.each([
    [2000, 29], // divisible by 400
    [2024, 29],
    [2026, 28],
    [2096, 29],
    [1900, 28],
    [2100, 28], // divisible by 100 but not 400
  ])('February %i has %i days', (year, days) => {
    expect(daysInMonth(year, 2)).toBe(days)
  })

  it('steps over 29 February only when it exists', () => {
    expect(addDays(date(2024, 2, 28), 1)).toEqual(date(2024, 2, 29))
    expect(addDays(date(2100, 2, 28), 1)).toEqual(date(2100, 3, 1))
  })

  it('moves 29 February to the 28th in a common year', () => {
    expect(withMonth(date(2024, 2, 29), 2025, 2)).toEqual(date(2025, 2, 28))
  })
})

describe('supported range', () => {
  it('stops at the first and last day', () => {
    expect(addDays(MIN_DATE, -1)).toEqual(date(1900, 1, 1))
    expect(addDays(MAX_DATE, 1)).toEqual(date(2100, 12, 31))
    expect(addDays(MIN_DATE, 1)).toEqual(date(1900, 1, 2))
  })

  it('clamps dates outside it', () => {
    expect(clampDate(date(1899, 12, 31))).toEqual(MIN_DATE)
    expect(clampDate(date(2101, 1, 1))).toEqual(MAX_DATE)
    expect(clampDate(date(2026, 6, 15))).toEqual(date(2026, 6, 15))
  })

  it('does not leave it by month', () => {
    expect(addMonths(date(1900, 1, 15), -1)).toEqual(date(1900, 1, 15))
    expect(addMonths(date(2100, 12, 15), 1)).toEqual(date(2100, 12, 15))
  })
})

it('crosses years and shortens the day when moving by month', () => {
  expect(addMonths(date(2026, 1, 15), -1)).toEqual(date(2025, 12, 15))
  expect(addMonths(date(2026, 12, 15), 1)).toEqual(date(2027, 1, 15))
  expect(addMonths(date(2026, 1, 31), 1)).toEqual(date(2026, 2, 28))
})

it('knows the first weekday of a month', () => {
  expect(firstWeekday(1900, 1)).toBe(1) // Monday
  expect(firstWeekday(2100, 12)).toBe(3) // Wednesday
})
