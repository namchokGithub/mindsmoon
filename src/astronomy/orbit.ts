import {
  Body,
  GeoMoon,
  GeoMoonState,
  GeoVector,
  KM_PER_AU,
  RotateVector,
  Rotation_EQD_ECT,
  Rotation_EQJ_ECL,
  Rotation_EQJ_ECT,
  SiderealTime,
  Vector,
} from 'astronomy-engine'
import { normalizeDegrees } from './zodiac'

/** Kilometres from the centre of the Earth. x points at the Sun along the ecliptic, z to its north. */
export type OrbitPoint = readonly [x: number, y: number, z: number]

export interface OrbitGeometry {
  readonly moon: OrbitPoint
  /** The path of the Moon over the month around the instant, in the directions of that instant. */
  readonly path: readonly OrbitPoint[]
  /** Tilt of the orbit against the ecliptic, in degrees. */
  readonly inclination: number
  /** Direction of the point where the Moon crosses the ecliptic northward, in degrees from the Sun. */
  readonly nodeFromSun: number
  /** Degrees between the Sun and the nearer of the two crossings, 0 to 90. */
  readonly sunToNode: number
  /** Degrees of the Moon north of the ecliptic. */
  readonly moonLatitude: number
  /** Degrees of the Moon east of the Sun: 0 at new moon, 180 at full moon. */
  readonly elongation: number
  /** Unit vector to the north pole of the Earth. */
  readonly earthPole: OrbitPoint
  /** Unit vector from the centre of the Earth to longitude 0 on the equator. */
  readonly greenwich: OrbitPoint
}

const DEGREES = 180 / Math.PI
const MS_PER_DAY = 86_400_000
const SIDEREAL_MONTH_DAYS = 27.321661
const PATH_POINTS = 180

/** Osculating orbital plane against the J2000 ecliptic. */
export function getOrbitalPlane(instant: Date): { inclination: number; node: number } {
  const { x, y, z, vx, vy, vz, t } = GeoMoonState(instant)
  const normal = RotateVector(Rotation_EQJ_ECL(), new Vector(y * vz - z * vy, z * vx - x * vz, x * vy - y * vx, t))
  return {
    inclination: Math.acos(normal.z / normal.Length()) * DEGREES,
    node: normalizeDegrees(Math.atan2(normal.x, -normal.y) * DEGREES),
  }
}

/** Where the Sun, the Earth and the Moon stand, seen in a frame that keeps the Sun in one place. */
export function getOrbitGeometry(instant: Date): OrbitGeometry {
  const toEcliptic = Rotation_EQJ_ECT(instant)
  const sun = RotateVector(toEcliptic, GeoVector(Body.Sun, instant, true))
  const sunLongitude = Math.atan2(sun.y, sun.x)
  const [cos, sin] = [Math.cos(sunLongitude), Math.sin(sunLongitude)]
  const facingSun = ({ x, y, z }: Vector, scale = 1): OrbitPoint => [
    (x * cos + y * sin) * scale,
    (y * cos - x * sin) * scale,
    z * scale,
  ]
  const moonAt = (time: Date) => facingSun(RotateVector(toEcliptic, GeoMoon(time)), KM_PER_AU)

  const moon = moonAt(instant)
  const path = Array.from({ length: PATH_POINTS + 1 }, (_, i) =>
    moonAt(new Date(instant.getTime() + (i / PATH_POINTS - 0.5) * SIDEREAL_MONTH_DAYS * MS_PER_DAY)),
  )

  const { inclination, node } = getOrbitalPlane(instant)
  // The plane is measured from the J2000 equinox, so measure the Sun from there too.
  const sunJ2000 = RotateVector(Rotation_EQJ_ECL(), GeoVector(Body.Sun, instant, true))
  const nodeFromSun = normalizeDegrees(node - Math.atan2(sunJ2000.y, sunJ2000.x) * DEGREES)
  const half = nodeFromSun % 180

  const equatorToEcliptic = Rotation_EQD_ECT(instant)
  const spin = (SiderealTime(instant) * 15) / DEGREES
  const fromEquator = (x: number, y: number, z: number) =>
    facingSun(RotateVector(equatorToEcliptic, new Vector(x, y, z, sun.t)))
  return {
    moon,
    path,
    inclination,
    nodeFromSun,
    sunToNode: Math.min(half, 180 - half),
    moonLatitude: Math.atan2(moon[2], Math.hypot(moon[0], moon[1])) * DEGREES,
    elongation: normalizeDegrees(Math.atan2(moon[1], moon[0]) * DEGREES),
    earthPole: fromEquator(0, 0, 1),
    greenwich: fromEquator(Math.cos(spin), Math.sin(spin), 0),
  }
}
