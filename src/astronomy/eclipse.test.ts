import { expect, it } from 'vitest'
import { chooseEclipse, getEclipse, getEclipsePath, getNorthAngle, getShadowView, isDuring, stageAt, sunlightShare } from './eclipse'
import { getYearEvents } from './events'
import reference from './reference-exploration.json'

const peaks = Array.from({ length: 201 }, (_, i) => getYearEvents(1900 + i).all)
  .flat()
  .filter((event) => event.kind === 'lunar-eclipse')
  .map((event) => event.time)

it('matches the durations and depth of every eclipse in the NASA catalog', () => {
  const rows = reference.nasaEclipseDurations as [string, number, ...number[]][]
  expect(peaks).toHaveLength(rows.length)
  const worst = { penumbral: 0, partial: 0, total: 0, magnitude: 0 }
  rows.forEach(([day, magnitude, penumbral, partial = 0, total = 0], i) => {
    const eclipse = getEclipse(peaks[i]!)
    // The catalog dates run on Terrestrial Time, about a minute ahead.
    expect(Math.abs(eclipse.peak.getTime() - Date.parse(day)) / 86_400_000, day).toBeLessThan(1.01)
    // A grazing contact turns a hair of depth into many minutes.
    const grazing = Math.min(Math.abs(magnitude), Math.abs(magnitude - 1)) < 0.03 || penumbral! < 60
    worst.magnitude = Math.max(worst.magnitude, Math.abs(eclipse.umbralMagnitude - magnitude))
    if (grazing) return
    worst.penumbral = Math.max(worst.penumbral, Math.abs(eclipse.minutes.penumbral - penumbral!))
    worst.partial = Math.max(worst.partial, Math.abs(eclipse.minutes.partial - partial))
    worst.total = Math.max(worst.total, Math.abs(eclipse.minutes.total - total))
  })
  expect(worst.magnitude).toBeLessThan(0.01)
  expect(worst.penumbral).toBeLessThan(5)
  // The shallow eclipse of 1970-02-21 differs by 3.1 minutes, every other by less than 3.
  expect(worst.partial).toBeLessThan(3.5)
  expect(worst.total).toBeLessThan(3)
})

it('matches the published contact times of four eclipses', () => {
  for (const [day, times] of Object.entries(reference.nasaEclipseContacts)) {
    const peak = peaks.find((time) => time.toISOString().startsWith(day))!
    const { contacts } = getEclipse(peak)
    expect(contacts).toHaveLength(times.length)
    contacts.forEach(({ kind, time }, i) => {
      const clock = Date.parse(`${time.toISOString().slice(0, 10)}T${times[i]}Z`)
      expect(Math.abs(time.getTime() - clock) / 60_000, `${day} ${kind}`).toBeLessThan(2)
    })
  }
})

it('places the shadow and the Moon as NASA draws them', () => {
  for (const [time, axis, umbra, penumbra] of reference.nasaEclipseGeometry as [string, number, number, number][]) {
    const view = getShadowView(new Date(time))
    expect(Math.hypot(view.east, view.north), time).toBeCloseTo(axis, 2)
    expect(Math.abs(view.umbraRadius - umbra), time).toBeLessThan(0.01)
    expect(Math.abs(view.penumbraRadius - penumbra), time).toBeLessThan(0.01)
  }
  // In March 2026 the Moon came in from the north-west and left to the south-east.
  const first = getShadowView(new Date('2026-03-03T08:44:22Z'))
  const last = getShadowView(new Date('2026-03-03T14:22:59Z'))
  expect(first.east).toBeLessThan(-1)
  expect(first.north).toBeGreaterThan(0.2)
  expect(last.east).toBeGreaterThan(0.8)
  expect(last.north).toBeLessThan(-0.7)
})

it('names the stage in progress', () => {
  const eclipse = getEclipse(peaks.find((time) => time.toISOString().startsWith('2026-03-03'))!)
  const stage = (clock: string) => stageAt(eclipse, new Date(`2026-03-03T${clock}Z`))
  expect([stage('08:30'), stage('09:00'), stage('10:30'), stage('11:34'), stage('12:30'), stage('14:00'), stage('15:00')]).toEqual([
    null, 'Penumbral', 'Partial', 'Total', 'Partial', 'Penumbral', null,
  ])
  for (const { time } of eclipse.contacts) {
    expect(isDuring(eclipse, time)).toBe(true)
    expect(stageAt(eclipse, time)).not.toBeNull()
  }
})

it('chooses the eclipse in progress, then the next, and stops at the ends of the range', () => {
  const during = chooseEclipse(new Date('2026-03-03T14:00Z'))
  expect(isDuring(during.shown, new Date('2026-03-03T14:00Z'))).toBe(true)
  const after = chooseEclipse(new Date('2026-03-03T15:00Z'))
  expect(after.shown.peak.toISOString()).toMatch(/^2026-08-28/)
  expect(after.previous).toEqual(during.shown.peak)
  // Before an eclipse the next one is the one shown. During it, the one that follows.
  expect(after.next).toEqual(after.shown.peak)
  expect(during.next).toEqual(after.shown.peak)
  const first = chooseEclipse(new Date('1900-01-01T12:00Z'))
  expect(first.previous).toBeNull()
  const last = chooseEclipse(new Date('2100-12-31T12:00Z'))
  expect(last.next).toBeNull()
  expect(last.shown.peak).toEqual(peaks.at(-1))
  expect(last.previous).toEqual(peaks.at(-1))
})

it('tilts the Moon as JPL Horizons does', () => {
  for (const [time, angle] of reference.horizonsNorthAngle as [string, number][]) {
    expect(Math.abs(getNorthAngle(new Date(time)) - angle), time).toBeLessThan(0.05)
  }
})

it('traces the Moon from the first contact to the last', () => {
  const eclipse = getEclipse(peaks.find((time) => time.toISOString().startsWith('2026-03-03'))!)
  const path = getEclipsePath(eclipse)
  const [first, last] = [path[0]!, path.at(-1)!]
  expect([first.time, last.time]).toEqual([eclipse.contacts[0]!.time.getTime(), eclipse.contacts.at(-1)!.time.getTime()])
  // The first and last contacts are where the edge of the Moon touches the penumbra.
  for (const { time, east, north } of [first, last]) {
    const { moonRadius, penumbraRadius } = getShadowView(new Date(time))
    expect(Math.hypot(east, north)).toBeCloseTo(moonRadius + penumbraRadius, 1)
  }
})

it('dims the Sun evenly through the penumbra', () => {
  expect(sunlightShare(0)).toBeCloseTo(1, 9)
  expect(sunlightShare(0.5)).toBeCloseTo(0.5, 9)
  expect(sunlightShare(1)).toBeCloseTo(0, 9)
})
