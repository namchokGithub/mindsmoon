import type { MoonOrientation } from '../astronomy/moon'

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
