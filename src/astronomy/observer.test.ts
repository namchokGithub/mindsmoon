import { InverseRefraction } from 'astronomy-engine'
import { describe, expect, it } from 'vitest'
import { getMoonOrientation } from './moon'
import { getRiseSet, getSkyPosition, type Coordinates } from './observer'
import reference from './reference-events.json'
import { startOfZonedDay, toZonedDate } from './time-zone'

const RADIANS = Math.PI / 180
const angleBetween = (a: number, b: number) => Math.abs(((((a - b + 540) % 360) + 360) % 360) - 180)
const at = ([latitude, longitude]: number[]): Coordinates => ({ latitude: latitude!, longitude: longitude! })

it.each(reference.horizonsSky)('matches the JPL Horizons sky at $time from $place', (row) => {
  const instant = new Date(row.time)
  const place = at(row.place)
  const { altitude, azimuth } = getSkyPosition(instant, place)
  // Horizons gives airless altitude, so take the refraction away again.
  expect(Math.abs(altitude + InverseRefraction('normal', altitude) - row.altitude)).toBeLessThan(0.02)
  expect(angleBetween(azimuth, row.azimuth) * Math.cos(row.altitude * RADIANS)).toBeLessThan(0.02)

  const { subEarth, roll } = getMoonOrientation(instant, place)
  expect(angleBetween(subEarth.longitude, row.subObserver[0]!)).toBeLessThan(0.15)
  expect(angleBetween(subEarth.latitude, row.subObserver[1]!)).toBeLessThan(0.15)

  // Bearing of the celestial pole from the Moon, clockwise from the zenith, by spherical trigonometry.
  const [h, a, lat] = [row.altitude * RADIANS, row.azimuth * RADIANS, place.latitude * RADIANS]
  const pole = Math.atan2(
    -Math.sin(a) * Math.cos(lat),
    Math.cos(h) * Math.sin(lat) - Math.sin(h) * Math.cos(lat) * Math.cos(a),
  )
  // Horizons measures the lunar pole from there toward the east, which is anticlockwise.
  expect(angleBetween(roll, pole / RADIANS - row.northPoleAngle)).toBeLessThan(0.05)
})

it.each(reference.usnoRiseSet)('matches USNO moonrise and moonset on $date in $timeZone', (row) => {
  const [year, month, day] = row.date as [number, number, number]
  const result = getRiseSet({ year, month, day }, at(row.place), row.timeZone)
  expect(result.kind).toBe(row.kind)
  if (result.kind !== 'crosses') return
  const minuteOfDay = (time: Date | null) =>
    time && (time.getTime() - startOfZonedDay({ year, month, day }, row.timeZone).getTime()) / 60_000
  for (const [found, expected] of [
    [result.rise, row.rise],
    [result.set, row.set],
  ] as const) {
    if (expected === null) expect(found).toBeNull()
    else {
      const [hours, minutes] = expected.split(':').map(Number) as [number, number]
      expect(Math.abs(minuteOfDay(found)! - hours * 60 - minutes)).toBeLessThan(2)
    }
  }
})

it('lifts the Moon by refraction near the horizon', () => {
  const low = reference.horizonsSky.find((row) => row.altitude > 0 && row.altitude < 1)!
  const lift = getSkyPosition(new Date(low.time), at(low.place)).altitude - low.altitude
  // Textbook refraction is 0.57° at the horizon and 0.41° one degree up.
  expect(lift).toBeGreaterThan(0.38)
  expect(lift).toBeLessThan(0.58)
})

describe('timezones', () => {
  it('starts the day at the skip where clocks jump over midnight', () => {
    const start = (year: number, month: number, day: number) =>
      startOfZonedDay({ year, month, day }, 'America/Sao_Paulo').toISOString()
    expect(start(2012, 10, 21)).toBe('2012-10-21T03:00:00.000Z')
    expect(start(2012, 10, 22)).toBe('2012-10-22T02:00:00.000Z')
    expect(start(2013, 2, 17)).toBe('2013-02-17T03:00:00.000Z')
  })

  it('starts days at local midnight, on both sides of a clock change', () => {
    const start = (day: number) => startOfZonedDay({ year: 2026, month: 3, day }, 'America/New_York').toISOString()
    expect(start(8)).toBe('2026-03-08T05:00:00.000Z')
    expect(start(9)).toBe('2026-03-09T04:00:00.000Z')
  })

  it('reads the civil date of another zone', () => {
    const instant = new Date('2026-01-01T03:00Z')
    expect(toZonedDate(instant, 'America/New_York')).toEqual({ year: 2025, month: 12, day: 31 })
    expect(toZonedDate(instant, 'Asia/Bangkok')).toEqual({ year: 2026, month: 1, day: 1 })
  })
})
