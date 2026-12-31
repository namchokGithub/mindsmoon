import { expect, it } from 'vitest'
import { formatShareLink, parseShareLink } from './share-link'

const PAGE = 'https://example.com/moon/?date=2001-01-01#x'

it('restores the moment it was made from', () => {
  for (const moment of [new Date(2026, 11, 24, 12), new Date(2026, 11, 24, 8, 28), new Date(1900, 0, 1, 0, 0), new Date(2100, 11, 31, 23, 59)]) {
    expect(parseShareLink(new URL(formatShareLink(moment, PAGE)).search)).toEqual(moment)
  }
})

it('leaves out the time at noon, and everything else in the address', () => {
  expect(formatShareLink(new Date(2026, 11, 24, 12), PAGE)).toBe('https://example.com/moon/?date=2026-12-24')
})

it('opens the same date in another timezone', () => {
  const original = process.env.TZ
  process.env.TZ = 'Asia/Bangkok'
  const { search } = new URL(formatShareLink(new Date(2026, 11, 24, 1), PAGE))
  process.env.TZ = 'America/Los_Angeles'
  expect((parseShareLink(search) as Date).getDate()).toBe(24)
  process.env.TZ = original
})

it('rejects dates that do not exist or lie outside the range', () => {
  for (const bad of ['1899-12-31', '2101-01-01', '2026-02-29', '2026-13-01', '2026-00-10', '26-1-1', '', '<script>', '2026-01-01&time=24:00', '2026-01-01&time=noon']) {
    expect(parseShareLink(`?date=${bad}`), bad).toBe('invalid')
  }
  expect(parseShareLink('')).toBeNull()
  expect(parseShareLink('?utm=1')).toBeNull()
})
