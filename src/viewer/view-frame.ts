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

/** The way round from one angle to another that is at most half a turn. */
export function shortTurn(from: number, to: number): number {
  const turn = (to - from + Math.PI) % (2 * Math.PI)
  return (turn < 0 ? turn + 2 * Math.PI : turn) - Math.PI
}

/** A frame on the way from one to another. `step` is the share of the way, 0 to 1. */
export function turnFrame(from: ViewFrame, to: ViewFrame, step: number): ViewFrame {
  const between = (start: number, end: number) => start + (end - start) * step
  return {
    pitch: between(from.pitch, to.pitch),
    yaw: between(from.yaw, to.yaw),
    sunAzimuth: from.sunAzimuth + shortTurn(from.sunAzimuth, to.sunAzimuth) * step,
    sunElevation: between(from.sunElevation, to.sunElevation),
    roll: from.roll + shortTurn(from.roll, to.roll) * step,
  }
}

/** Where the Sun stands in the welcome view, and how far that view leans to bring the light to the top. */
const WELCOME_SUN = 0.95
const WELCOME_ROLL = -0.85

/**
 * The same Moon and sunlight from a place beside the line to Earth, where the lit side shows on any
 * date. Seen from Earth, a new moon would leave the welcome in the dark.
 */
export function toWelcomeFrame(frame: ViewFrame): ViewFrame {
  const aside = shortTurn(WELCOME_SUN, frame.sunAzimuth)
  return { ...frame, yaw: frame.yaw - aside, sunAzimuth: WELCOME_SUN, roll: WELCOME_ROLL }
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
