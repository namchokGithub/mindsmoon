import { Body, Illumination } from 'astronomy-engine'
import { expect, it } from 'vitest'
import { getMoonOrientation } from '../astronomy/moon'
import { Euler, Vector3 } from 'three'
import { SURFACE_FEATURES } from '../surface/features'
import { toSurfaceVector, toViewDirection, toViewFrame } from './view-frame'

it('lights the same fraction of the rendered disc as the ephemeris, on the correct side', () => {
  for (let time = Date.UTC(1900, 0, 1); time < Date.UTC(2101, 0, 1); time += 211 * 86_400_000) {
    const instant = new Date(time)
    const { sunAzimuth, sunElevation } = toViewFrame(getMoonOrientation(instant))
    const towardCamera = Math.cos(sunAzimuth) * Math.cos(sunElevation)
    expect((1 + towardCamera) / 2).toBeCloseTo(Illumination(Body.Moon, instant).phase_fraction, 3)
  }
  // First quarter 2026-01-26 and last quarter 2026-01-10
  expect(toViewFrame(getMoonOrientation(new Date('2026-01-26T04:48Z'))).sunAzimuth).toBeCloseTo(Math.PI / 2, 1)
  expect(toViewFrame(getMoonOrientation(new Date('2026-01-10T15:48Z'))).sunAzimuth).toBeCloseTo(-Math.PI / 2, 1)
})

it('turns surface points the way the 3D Moon turns', () => {
  const place = { latitude: 13.75, longitude: 100.5 }
  for (const instant of [new Date('2026-03-03T12:00Z'), new Date('2061-09-09T00:00Z')]) {
    const orientation = getMoonOrientation(instant, place)
    const frame = toViewFrame(orientation)
    const middle = toViewDirection(frame, orientation.subEarth)
    ;[0, 0, 1].forEach((value, axis) => expect(middle[axis]).toBeCloseTo(value, 9))
    const sun = new Vector3()
      .setFromSphericalCoords(1, Math.PI / 2 - frame.sunElevation, frame.sunAzimuth)
      .applyAxisAngle(new Vector3(0, 0, 1), -frame.roll)
    toViewDirection(frame, orientation.subSolar).forEach((value, axis) =>
      expect(value).toBeCloseTo(sun.getComponent(axis), 9),
    )
    // Moon.tsx nests one group turned by pitch and yaw in another turned by roll.
    for (const feature of SURFACE_FEATURES) {
      const drawn = new Vector3(...toSurfaceVector(feature))
        .applyEuler(new Euler(frame.pitch, frame.yaw, 0))
        .applyEuler(new Euler(0, 0, -frame.roll))
      toViewDirection(frame, feature).forEach((value, axis) => expect(value).toBeCloseTo(drawn.getComponent(axis), 9))
    }
  }
})
