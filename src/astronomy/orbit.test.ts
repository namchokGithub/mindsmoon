import { expect, it } from 'vitest'
import { getMoonState } from './moon'
import { getMoonPosition, getOrbitalPlane, getOrbitGeometry } from './orbit'
import reference from './reference-exploration.json'
import { getYearEvents } from './events'
import events from './reference-events.json'
import { normalizeDegrees } from './zodiac'

const apart = (a: number, b: number) => Math.abs(normalizeDegrees(a - b + 180) - 180)

it('tilts and turns the orbit as JPL Horizons does, 1900 to 2100', () => {
  expect(reference.horizonsLunarOrbit).toHaveLength(25)
  for (const [time, inclination, node] of reference.horizonsLunarOrbit as [string, number, number][]) {
    const plane = getOrbitalPlane(new Date(time))
    expect(Math.abs(plane.inclination - inclination), time).toBeLessThan(0.02)
    expect(apart(plane.node, node), time).toBeLessThan(0.2)
  }
})

it('puts the Moon where Horizons has it relative to the Sun', () => {
  for (const { time, moon, sun } of reference.horizonsEcliptic) {
    const orbit = getOrbitGeometry(new Date(time))
    expect(apart(orbit.elongation, (moon[0] as number) - (sun[0] as number)), time).toBeLessThan(0.025)
    expect(Math.abs(orbit.moonLatitude - (moon[1] as number)), time).toBeLessThan(0.02)
    expect(Math.hypot(...orbit.moon)).toBeCloseTo(getMoonState(new Date(time)).distanceKm, 0)
  }
})

it('passes through the Moon itself, half way along the path', () => {
  const { moon, path } = getOrbitGeometry(new Date('2026-05-05T00:00Z'))
  moon.forEach((value, axis) => expect(path[(path.length - 1) / 2]![axis]).toBeCloseTo(value, 3))
})

it('crosses the ecliptic northward in the direction it gives', () => {
  const { path, nodeFromSun } = getOrbitGeometry(new Date('2026-05-05T00:00Z'))
  const rising = path.findIndex((point, i) => i > 0 && path[i - 1]![2] < 0 && point[2] >= 0)
  const [x, y] = path[rising]!
  // The plane swings by about a degree during the month.
  expect(apart((Math.atan2(y, x) * 180) / Math.PI, nodeFromSun)).toBeLessThan(4)
})

it('has the Sun near a node at every eclipse', () => {
  for (const event of getYearEvents(2026).all.filter(({ kind }) => kind === 'lunar-eclipse')) {
    const { sunToNode, elongation } = getOrbitGeometry(event.time)
    expect(sunToNode).toBeLessThan(18)
    expect(apart(elongation, 180)).toBeLessThan(1)
  }
})

it('leans the north pole toward the Sun in June and away in December', () => {
  const towardSun = (day: string) => Math.asin(getOrbitGeometry(new Date(day)).earthPole[0]) * (180 / Math.PI)
  expect(towardSun('2026-06-21T08:24Z')).toBeCloseTo(23.44, 1)
  expect(towardSun('2026-12-21T20:50Z')).toBeCloseTo(-23.44, 1)
  // At 12:00 UT the meridian of Greenwich faces the Sun, give or take the equation of time.
  const { greenwich } = getOrbitGeometry(new Date('2026-04-15T12:00Z'))
  expect(greenwich[0]).toBeGreaterThan(0.95)
})

it('marks both nodes on the path, on the ecliptic, in every month of the range', () => {
  for (let year = 1900; year <= 2100; year++) {
    for (let month = 0; month < 12; month++) {
      const { ascending, descending, nodeFromSun } = getOrbitGeometry(new Date(Date.UTC(year, month, 15)))
      const angle = ([x, y]: readonly number[]) => (Math.atan2(y!, x!) * 180) / Math.PI
      expect(ascending[2]).toBe(0)
      expect(descending[2]).toBe(0)
      expect(apart(angle(ascending), nodeFromSun)).toBeLessThan(4)
      expect(apart(angle(descending), nodeFromSun + 180)).toBeLessThan(4)
    }
  }
})

it('has the nearest and farthest points of the path at the distances of JPL Horizons', () => {
  const apsides = (events.horizonsApsides2026 as [string, string, number][]).filter(([time]) => time.startsWith('2026'))
  expect(apsides.length).toBeGreaterThan(20)
  for (const [time, kind, km] of apsides) {
    const { nearest, farthest } = getOrbitGeometry(new Date(time))
    // Near one perigee the path can also reach the next, which may be nearer.
    const drawn = Math.hypot(...(kind === 'perigee' ? nearest : farthest))
    expect(Math.abs(drawn - km), time).toBeLessThan(75)
  }
})

it('gives the same Moon alone as with its orbit, turned with the Sun', () => {
  const [start, later] = [new Date('2026-05-05T00:00Z'), new Date('2026-05-08T00:00Z')]
  expect(getMoonPosition(start).moon).toEqual(getOrbitGeometry(start).moon)
  // Three days on, the Moon stands on the path of the first day, once that has turned with the Sun.
  const { path, sunLongitude } = getOrbitGeometry(start)
  const { moon, sunLongitude: laterSun } = getMoonPosition(later)
  const turn = ((laterSun - sunLongitude) * Math.PI) / 180
  const [x, y] = [moon[0] * Math.cos(turn) - moon[1] * Math.sin(turn), moon[0] * Math.sin(turn) + moon[1] * Math.cos(turn)]
  const gaps = path.map((point) => Math.hypot(point[0] - x, point[1] - y, point[2] - moon[2]))
  // Points of the path are about 13,000 km apart.
  expect(Math.min(...gaps)).toBeLessThan(7500)
})
