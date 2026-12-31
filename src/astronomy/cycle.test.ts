import { expect, it } from 'vitest'
import { getLunarCycle } from './cycle'
import { getYearEvents } from './events'

const HOUR = 3_600_000

it('has eight phases in order, an eighth of a turn apart', () => {
  for (const day of ['1900-01-15', '2026-03-10', '2100-12-31']) {
    const { start, end, phases } = getLunarCycle(new Date(day))
    expect(phases).toHaveLength(8)
    expect(phases[0]!.time).toEqual(start)
    expect(phases.map(({ waxing }) => waxing)).toEqual([true, true, true, true, false, false, false, false])
    phases.forEach((phase, i) => {
      if (i > 0) expect(phase.time > phases[i - 1]!.time).toBe(true)
      // The phase angle fixes the lit share. The Sun is not infinitely far, which moves it a little.
      expect(phase.illumination).toBeCloseTo((1 - Math.cos((i * Math.PI) / 4)) / 2, 1)
    })
    expect(end > phases[7]!.time).toBe(true)
  }
})

it('agrees with the event list on phases, perigees and apogees', () => {
  const cycle = getLunarCycle(new Date('2026-03-10T00:00Z'))
  const listed = getYearEvents(2026).all.filter((event) => event.time >= cycle.start && event.time < cycle.end)
  const near = (time: Date, kind: string) =>
    listed.some((event) => event.kind === kind && Math.abs(event.time.getTime() - time.getTime()) < 60_000)
  expect(near(cycle.phases[2]!.time, 'first-quarter')).toBe(true)
  expect(near(cycle.phases[4]!.time, 'full-moon')).toBe(true)
  expect(near(cycle.phases[6]!.time, 'last-quarter')).toBe(true)
  const apsides = listed.filter((event) => event.kind === 'perigee' || event.kind === 'apogee')
  expect(cycle.apsides.map((apsis) => apsis.kind)).toEqual(apsides.map((event) => event.kind))
  for (const apsis of cycle.apsides) {
    expect(near(apsis.time, apsis.kind)).toBe(true)
    const reach = cycle.samples.map((sample) => sample.distanceKm)
    if (apsis.kind === 'perigee') expect(apsis.distanceKm).toBeLessThanOrEqual(Math.min(...reach) + 1)
  }
})

it('puts an instant in the lunation that contains it, also at a new moon', () => {
  const { start, end } = getLunarCycle(new Date('2026-06-20T00:00Z'))
  expect(getLunarCycle(start).start).toEqual(start)
  expect(getLunarCycle(new Date(end.getTime() - HOUR)).start).toEqual(start)
  const following = getLunarCycle(end)
  expect(Math.abs(following.start.getTime() - end.getTime())).toBeLessThan(1000)
  // A few minutes earlier belongs to the lunation before
  expect(getLunarCycle(new Date(start.getTime() - HOUR)).start < start).toBe(true)
})
