import type { MoonOrientation, SurfacePoint } from '../astronomy/moon'

/**
 * The Moon as the default camera sees it. The camera looks along -z with lunar north up, and the
 * point facing Earth sits at +z. All angles are in radians.
 */
export interface ViewFrame {
  /** Rotation of the Moon about x and then y, which brings the point facing Earth to +z. */
  readonly pitch: number
  readonly yaw: number
  /** Direction of the Sun: 0 is behind the camera, a positive quarter turn is to the right. */
  readonly sunAzimuth: number
  readonly sunElevation: number
  /** Clockwise turn of the finished picture, Moon and sunlight together. */
  readonly roll: number
}

const RADIANS = Math.PI / 180

export function toViewFrame({ subEarth, subSolar, roll }: MoonOrientation): ViewFrame {
  const pitch = subEarth.latitude * RADIANS
  const yaw = -subEarth.longitude * RADIANS

  const longitude = subSolar.longitude * RADIANS + yaw
  const latitude = subSolar.latitude * RADIANS
  const x = Math.cos(latitude) * Math.sin(longitude)
  const y = Math.sin(latitude)
  const z = Math.cos(latitude) * Math.cos(longitude)
  return {
    pitch,
    yaw,
    sunAzimuth: Math.atan2(x, y * Math.sin(pitch) + z * Math.cos(pitch)),
    sunElevation: Math.asin(y * Math.cos(pitch) - z * Math.sin(pitch)),
    roll: roll * RADIANS,
  }
}

/** Unit vector from the centre of the Moon to a surface point, as the default camera sees it. */
export function toViewDirection({ pitch, yaw, roll }: ViewFrame, point: SurfacePoint): [x: number, y: number, z: number] {
  const [x, y, z] = toSurfaceVector(point)
  const across = x * Math.cos(yaw) + z * Math.sin(yaw)
  const toward = z * Math.cos(yaw) - x * Math.sin(yaw)
  const up = y * Math.cos(pitch) - toward * Math.sin(pitch)
  return [
    across * Math.cos(roll) + up * Math.sin(roll),
    up * Math.cos(roll) - across * Math.sin(roll),
    y * Math.sin(pitch) + toward * Math.cos(pitch),
  ]
}

/** Unit vector to a surface point, with longitude 0 at +z and north at +y. */
export function toSurfaceVector({ longitude, latitude }: SurfacePoint): [x: number, y: number, z: number] {
  const [east, north] = [longitude * RADIANS, latitude * RADIANS]
  return [Math.cos(north) * Math.sin(east), Math.sin(north), Math.cos(north) * Math.cos(east)]
}
