import { normalizeDegrees } from '../astronomy/zodiac'

/** Half the width of the drawing. Every radius of the wheel is in the same units, from the outside in. */
export const HALF = 220
export const FRAME = { outer: 218.5, inner: 207.5 }
export const SIGNS = { outer: 206, inner: 167 }
export const SCALE = { outer: 167, inner: 150 }
export const STARS = { outer: 150, inner: 125 }
export const CENTRE = 53

/** The ecliptic on the chart inside the rings, and the units for each degree north, toward the centre. */
const ECLIPTIC = 97
const LATITUDE_UNITS = 1.12

export const toChartRadius = (latitude: number) => ECLIPTIC - latitude * LATITUDE_UNITS

/** Longitude 0 is at the left and grows counterclockwise, as on traditional charts. */
export function point(longitude: number, radius: number): [x: number, y: number] {
  const angle = (longitude * Math.PI) / 180
  return [-Math.cos(angle) * radius, Math.sin(angle) * radius]
}

const at = (longitude: number, radius: number) => point(longitude, radius).map((value) => value.toFixed(2)).join(' ')

export function ringPath(from: number, to: number, { inner, outer }: { inner: number; outer: number }): string {
  const large = to - from > 180 ? 1 : 0
  return `M${at(from, outer)}A${outer} ${outer} 0 ${large} 0 ${at(to, outer)}L${at(to, inner)}A${inner} ${inner} 0 ${large} 1 ${at(from, inner)}Z`
}

export function spokePath(longitude: number, from: number, to: number): string {
  return `M${at(longitude, from)}L${at(longitude, to)}`
}

export function chartPath(stars: readonly { longitude: number; latitude: number }[]): string {
  return `M${stars.map(({ longitude, latitude }) => at(longitude, toChartRadius(latitude))).join('L')}`
}

/** Whether a longitude is in the lower half, where text has to run the other way to stay upright. */
const isBelow = (longitude: number) => normalizeDegrees(longitude) < 180

/** A line for text along a ring, centred on a longitude. `size` is that of the text, to centre it on the radius. */
export function textArc(longitude: number, radius: number, size: number): string {
  const below = isBelow(longitude)
  const line = radius + (below ? 0.35 : -0.35) * size
  const [from, to] = below ? [longitude - 45, longitude + 45] : [longitude + 45, longitude - 45]
  return `M${at(from, line)}A${line} ${line} 0 0 ${below ? 0 : 1} ${at(to, line)}`
}

/** The turn in degrees that puts short text along the ring. */
export function textTurn(longitude: number): number {
  return 90 - normalizeDegrees(longitude) + (isBelow(longitude) ? 0 : 180)
}

/** A wave around a ring. Two of them, out of step, make the braid that engravers call guilloche. */
export function wavePath(radius: number, height: number, waves: number, phase: number): string {
  const steps = waves * 12
  const points = Array.from({ length: steps }, (_, i) => {
    const turn = i / steps
    return at(turn * 360, radius + height * Math.sin(2 * Math.PI * (turn * waves + phase)))
  })
  return `M${points.join('L')}Z`
}
