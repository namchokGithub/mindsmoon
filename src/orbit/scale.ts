import { Color, Vector3 } from 'three'
import type { OrbitPoint } from '../astronomy/orbit'

/** Scene units for each kilometre. The Moon's orbit is about 3.8 units wide each way. */
export const UNITS_PER_KM = 1e-5
/** True sizes would be dots. The page tells readers about this factor. */
const BODY_SCALE = 10
export const EARTH_KM = 6371
export const EARTH_RADIUS = EARTH_KM * UNITS_PER_KM * BODY_SCALE
export const MOON_RADIUS = 1737.4 * UNITS_PER_KM * BODY_SCALE
/** The drawn part of the reference plane, which has no edge in the sky. */
export const PLANE_RADIUS = 4.6

/** The north of the ecliptic points up. */
export const toScene = ([x, y, z]: OrbitPoint, scale = UNITS_PER_KM) => new Vector3(x * scale, z * scale, -y * scale)

/** A point of the reference plane, by its angle from the Sun and its distance from the Earth in scene units. */
export const onPlane = (degrees: number, radius: number) => {
  const angle = (degrees * Math.PI) / 180
  return new Vector3(Math.cos(angle) * radius, 0, -Math.sin(angle) * radius)
}

/** A color of the design system. */
export const token = (name: string) =>
  new Color(getComputedStyle(document.documentElement).getPropertyValue(`--moon-${name}`).trim())
