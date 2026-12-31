import { afterEach, beforeEach, expect, it } from 'vitest'
import { getYearEvents, type LunarEvent } from './events'
import reference from './reference-events.json'

const originalTimezone = process.env.TZ
beforeEach(() => {
  process.env.TZ = 'UTC'
})
afterEach(() => {
  process.env.TZ = originalTimezone
})

const minutesApart = (event: LunarEvent, time: string) =>
  Math.abs(event.time.getTime() - new Date(time).getTime()) / 60_000
const ofKind = (year: number, ...kinds: LunarEvent['kind'][]) =>
  getYearEvents(year).all.filter((event) => kinds.includes(event.kind))

it('finds exactly the eclipses of the NASA catalog, 1900 to 2100', () => {
  const found = Array.from({ length: 201 }, (_, i) => ofKind(1900 + i, 'lunar-eclipse')).flat()
  const expected = reference.nasaEclipses as [string, string][]
  const missing = expected.filter(([time]) => !found.some((event) => minutesApart(event, time) < 5))
  const extra = found.filter((event) => !expected.some(([time]) => minutesApart(event, time) < 5))
  expect(missing).toEqual([])
  expect(extra).toEqual([])
  const wrongType = expected.filter(
    ([time, type]) => !found.some((event) => minutesApart(event, time) < 5 && 'eclipse' in event && event.eclipse === type),
  )
  // The Moon misses the umbra by less than 0.5% of its diameter in the catalog and just grazes it
  // here. Catalogs that size the Earth's shadow differently also disagree about these.
  expect(wrongType).toEqual([
    ['1900-06-13T03:27Z', 'penumbral'],
    ['1988-03-03T16:12Z', 'penumbral'],
    ['2042-09-29T10:44Z', 'penumbral'],
  ])
})

it('matches JPL Horizons perigees and apogees of 2026', () => {
  const found = ofKind(2026, 'perigee', 'apogee')
  const expected = reference.horizonsApsides2026 as [string, string, number][]
  expect(found.map((event) => event.kind)).toEqual(expected.map(([, kind]) => kind))
  expected.forEach(([time, , distanceKm], i) => {
    const event = found[i]!
    // Horizons was sampled every 30 minutes
    expect(minutesApart(event, time), time).toBeLessThan(45)
    expect(Math.abs(('distanceKm' in event ? event.distanceKm : 0) - distanceKm), time).toBeLessThan(75)
  })
})

it('names the supermoons that NASA listed as upcoming on 2026-12-23', () => {
  const season = [...ofKind(2026, 'supermoon'), ...ofKind(2027, 'supermoon')]
    .map((event) => event.time.toISOString().slice(0, 16))
    .filter((time) => time > '2026-12-23' && time < '2027-06')
  expect(season).toEqual(['2026-12-24T01:28', '2027-01-22T12:17', '2027-02-20T23:24'])
})

it('names the micromoons that Fred Espenak lists for 2026 and 2027', () => {
  // astropixels.com, Full Moon at Apogee, through earthsky.org and lex.dk
  const days = [2026, 2027].flatMap((year) => ofKind(year, 'micromoon')).map((event) => event.time.toISOString().slice(0, 10))
  expect(days).toEqual(['2026-05-01', '2026-05-31', '2026-06-29', '2027-06-19', '2027-07-18', '2027-08-17'])
  const closest = ofKind(2026, 'supermoon').at(-1)!
  // Horizons puts the perigee seven hours later at 356,648 km
  expect('distanceKm' in closest && closest.distanceKm).toBeCloseTo(356_700, -3)
})

it('finds an eclipse whose year begins minutes before the full moon', () => {
  process.env.TZ = 'Australia/Darwin'
  expect(ofKind(2066, 'lunar-eclipse').length + ofKind(2067, 'lunar-eclipse').length).toBe(
    reference.nasaEclipses.filter(([time]) => {
      const year = new Date(time!).getFullYear()
      return year === 2066 || year === 2067
    }).length,
  )
  expect(ofKind(2067, 'lunar-eclipse').length).toBeGreaterThan(0)
})

it('refiles events after moving to a zone that shares only its winter time', () => {
  process.env.TZ = 'America/New_York'
  expect(getYearEvents(2026).byDay.get(828)!.map((event) => event.kind)).toContain('lunar-eclipse')
  process.env.TZ = 'America/Panama'
  expect(getYearEvents(2026).byDay.get(827)!.map((event) => event.kind)).toContain('lunar-eclipse')
})

it('files an event under the local day, and under one year only', () => {
  // Full moon and supermoon 2026-12-24 01:28 UTC
  expect(getYearEvents(2026).byDay.get(1224)!.map((event) => event.kind)).toEqual(['full-moon', 'supermoon', 'perigee'])
  process.env.TZ = 'America/New_York'
  expect(getYearEvents(2026).byDay.get(1223)!.map((event) => event.kind)).toEqual(['full-moon', 'supermoon'])
  // New moon 2100-12-30 23:56 UTC is already 31 December in Bangkok
  process.env.TZ = 'Asia/Bangkok'
  expect(getYearEvents(2100).byDay.get(1231)!.map((event) => event.kind)).toContain('new-moon')
})
