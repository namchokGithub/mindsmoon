import { Body, Illumination } from 'astronomy-engine'
import { expect, it } from 'vitest'
import { getMoonOrientation } from '../astronomy/moon'
import { toViewFrame } from './view-frame'

it('lights the same fraction of the rendered disc as the ephemeris, on the correct side', () => {
  for (let time = Date.UTC(1998, 0, 1); time < Date.UTC(2101, 0, 1); time += 211 * 86_400_000) {
    const instant = new Date(time)
    const { sunAzimuth, sunElevation } = toViewFrame(getMoonOrientation(instant))
    const towardCamera = Math.cos(sunAzimuth) * Math.cos(sunElevation)
    expect((1 + towardCamera) / 2).toBeCloseTo(Illumination(Body.Moon, instant).phase_fraction, 3)
  }
  // First quarter 2026-01-26 and last quarter 2026-01-10
  expect(toViewFrame(getMoonOrientation(new Date('2026-01-26T04:48Z'))).sunAzimuth).toBeCloseTo(Math.PI / 2, 1)
  expect(toViewFrame(getMoonOrientation(new Date('2026-01-10T15:48Z'))).sunAzimuth).toBeCloseTo(-Math.PI / 2, 1)
})
