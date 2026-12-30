import { Body, Illumination, KM_PER_AU, SearchMoonPhase } from 'astronomy-engine'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { MAX_DATE, MAX_YEAR, MIN_DATE, MIN_YEAR, toCalendarDate, localInstant } from './calendar-date'
import { getDayPhase, getMonthPhases, getMoonOrientation, getMoonState } from './moon'
import reference from './reference-data.json'
import older from './reference-events.json'

const originalTimezone = process.env.TZ
beforeEach(() => {
  process.env.TZ = 'UTC'
})
afterEach(() => {
  process.env.TZ = originalTimezone
})

const date = (year: number, month: number, day: number) => ({ year, month, day })
const angleBetween = (a: number, b: number) => Math.abs(((a - b + 540) % 360) - 180)

describe('accuracy against published ephemerides, 1998 to 2100', () => {
  it('matches USNO principal phase times within three minutes', () => {
    for (const [time, longitude] of reference.usnoPhases as [string, number][]) {
      const expected = new Date(time)
      const found = SearchMoonPhase(longitude, new Date(expected.getTime() - 86_400_000), 2)!
      expect(Math.abs(found.date.getTime() - expected.getTime()) / 60_000, time).toBeLessThan(3)
    }
  })

  it('stays within three minutes back to 1900, for birthdays', () => {
    for (const [time, longitude] of older.usnoOldPhases as [string, number][]) {
      const expected = new Date(time)
      const found = SearchMoonPhase(longitude, new Date(expected.getTime() - 86_400_000), 2)!
      expect(Math.abs(found.date.getTime() - expected.getTime()) / 60_000, time).toBeLessThan(3)
    }
  })

  it('gives the day of every USNO phase its principal name', () => {
    const names = { 0: 'New moon', 90: 'First quarter', 180: 'Full moon', 270: 'Last quarter' }
    for (const [time, longitude] of reference.usnoPhases as [string, keyof typeof names][]) {
      const instant = new Date(time)
      const minutes = instant.getUTCHours() * 60 + instant.getUTCMinutes()
      if (minutes < 3 || minutes > 1436) continue // the tolerance above could move it a day
      expect(getDayPhase(toCalendarDate(instant)).name, time).toBe(names[longitude])
    }
  })

  it.each(reference.horizonsMoon)('matches JPL Horizons at $time', (row) => {
    const instant = new Date(row.time)
    const day = toCalendarDate(instant)
    expect(Math.abs(getDayPhase(day).illumination * 100 - row.illuminatedPercent)).toBeLessThan(0.05)
    // Astronomy Engine's lunar series stays within 58 km of JPL over the whole range.
    expect(Math.abs(getMoonState(instant).distanceKm - row.distanceAu * KM_PER_AU)).toBeLessThan(75)

    const { subEarth, subSolar } = getMoonOrientation(instant)
    expect(angleBetween(subEarth.longitude, row.subEarth[0]!)).toBeLessThan(0.15)
    expect(angleBetween(subEarth.latitude, row.subEarth[1]!)).toBeLessThan(0.15)
    expect(angleBetween(subSolar.longitude, row.subSolar[0]!)).toBeLessThan(0.15)
    expect(angleBetween(subSolar.latitude, row.subSolar[1]!)).toBeLessThan(0.15)
  })
})

describe('day phases', () => {
  it('names each principal phase once per lunation, always in order', () => {
    const cycle = ['New moon', 'First quarter', 'Full moon', 'Last quarter']
    const seen: string[] = []
    for (const year of [MIN_YEAR, 2024, MAX_YEAR]) {
      seen.length = 0
      for (let month = 1; month <= 12; month++) {
        for (const day of getMonthPhases(year, month)) if (cycle.includes(day.name)) seen.push(day.name)
      }
      expect(seen.length).toBeGreaterThanOrEqual(48)
      seen.forEach((name, i) => {
        if (i > 0) expect(name).toBe(cycle[(cycle.indexOf(seen[i - 1]!) + 1) % 4])
      })
    }
  })

  it('covers 29 February', () => {
    expect(getMonthPhases(2024, 2)).toHaveLength(29)
    expect(getMonthPhases(2100, 2)).toHaveLength(28)
  })

  it('waxes before the full moon and wanes after it', () => {
    // Full moon 2026-01-03 10:03 UTC
    expect(getDayPhase(date(2026, 1, 1))).toMatchObject({ name: 'Waxing gibbous', waxing: true })
    expect(getDayPhase(date(2026, 1, 3)).name).toBe('Full moon')
    expect(getDayPhase(date(2026, 1, 5))).toMatchObject({ name: 'Waning gibbous', waxing: false })
  })
})

describe('moon state', () => {
  it('starts the age at zero at the exact moment of a new moon', () => {
    for (let month = 0; month < 1236; month += 7) {
      const newMoon = SearchMoonPhase(0, new Date(Date.UTC(1998, month, 1)), 40)!.date
      const { ageDays, waxing } = getMoonState(newMoon)
      expect(ageDays, newMoon.toISOString()).toBeLessThan(0.01)
      expect(waxing).toBe(true)
    }
  })

  it('works on the first and last supported day', () => {
    // The new moon before the range fell on 1997-12-29 at 16:57 UTC
    expect(getMoonState(localInstant(MIN_DATE, 12)).ageDays).toBeCloseTo(2.79, 1)
    const last = getMoonState(localInstant(MAX_DATE, 12))
    expect(last.nextFullMoon.getTime()).toBeGreaterThan(Date.UTC(2101, 0, 1))
    expect(last.nextNewMoon.getTime()).toBeGreaterThan(Date.UTC(2100, 11, 31))
  })

  it('still reports a full moon that happened earlier on the selected day', () => {
    // 10:03 UTC is before noon
    expect(getMoonState(localInstant(date(2026, 1, 3), 12)).nextFullMoon.toISOString()).toMatch(/^2026-01-03T10:0/)
    expect(getMoonState(localInstant(date(2026, 1, 4), 12)).nextFullMoon.toISOString()).toMatch(/^2026-02-01T/)
  })
})

describe('timezones', () => {
  it.each([
    ['UTC', 3],
    ['Pacific/Kiritimati', 4], // UTC+14
    ['Pacific/Pago_Pago', 2], // UTC-11
  ])('puts the 2026-01-03 10:03 UTC full moon on the local day in %s', (timezone, day) => {
    process.env.TZ = timezone
    const full = getMonthPhases(2026, 1).filter((entry) => entry.name === 'Full moon')
    expect(full.map((entry) => entry.date.day)).toEqual([day])
  })

  it('samples local noon, on both sides of a daylight saving change', () => {
    process.env.TZ = 'America/New_York'
    // Clocks went forward on 2026-03-08
    expect(localInstant(date(2026, 3, 7), 12).toISOString()).toBe('2026-03-07T17:00:00.000Z')
    expect(localInstant(date(2026, 3, 8), 12).toISOString()).toBe('2026-03-08T16:00:00.000Z')
    expect(getDayPhase(date(2026, 3, 8)).illumination).toBeCloseTo(
      Illumination(Body.Moon, new Date('2026-03-08T16:00:00Z')).phase_fraction,
      10,
    )
  })
})
