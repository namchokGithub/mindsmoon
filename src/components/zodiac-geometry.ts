import { at } from './instrument-geometry'

/** Radii of the wheel, from the outside in. */
export const SIGNS = { outer: 206, inner: 167 }
export const SCALE = { outer: 167, inner: 150 }
export const STARS = { outer: 150, inner: 125 }
export const CENTRE = 53

/** The ecliptic on the chart inside the rings, and the units for each degree north, toward the centre. */
const ECLIPTIC = 97
const LATITUDE_UNITS = 1.12

export const toChartRadius = (latitude: number) => ECLIPTIC - latitude * LATITUDE_UNITS

export function chartPath(stars: readonly { longitude: number; latitude: number }[]): string {
  return `M${stars.map(({ longitude, latitude }) => at(longitude, toChartRadius(latitude))).join('L')}`
}
