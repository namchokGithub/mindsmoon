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
  /** The instant, in milliseconds. */
  readonly time: number
  readonly moon: OrbitPoint
  /** The path of the Moon over the month around the instant, in the directions of that instant. */
  readonly path: readonly OrbitPoint[]
  /** Where the path crosses the ecliptic northward and southward, at the crossings nearest in time. */
  readonly ascending: OrbitPoint
  readonly descending: OrbitPoint
  /** The points of the path nearest to the Earth and farthest from it. */
  readonly nearest: OrbitPoint
  readonly farthest: OrbitPoint
  /** Ecliptic longitude of the Sun, in degrees. The frame turns with it. */
  readonly sunLongitude: number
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
/** Points to look at beyond each end of the path for a node. Two of a kind can be over 28 days apart. */
const NODE_MARGIN = 15

/** Osculating orbital plane against the J2000 ecliptic. */
export function getOrbitalPlane(instant: Date): { inclination: number; node: number } {
  const { x, y, z, vx, vy, vz, t } = GeoMoonState(instant)
  const normal = RotateVector(Rotation_EQJ_ECL(), new Vector(y * vz - z * vy, z * vx - x * vz, x * vy - y * vx, t))
  return {
    inclination: Math.acos(normal.z / normal.Length()) * DEGREES,
    node: normalizeDegrees(Math.atan2(normal.x, -normal.y) * DEGREES),
  }
}

/** The directions of an instant: the ecliptic, turned so that x points at the Sun. */
function getSunFrame(instant: Date) {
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
  return { sun, sunLongitude: normalizeDegrees(sunLongitude * DEGREES), facingSun, moonAt }
}

/** The Moon alone, for drawing it on the way between two moments. */
export function getMoonPosition(instant: Date): Pick<OrbitGeometry, 'moon' | 'sunLongitude'> {
  const { moonAt, sunLongitude } = getSunFrame(instant)
  return { moon: moonAt(instant), sunLongitude }
}

/** The crossing of the ecliptic nearest to the middle of the path. The path must be longer than the time between two of a kind. */
function findCrossing(path: readonly OrbitPoint[], northward: boolean): OrbitPoint {
  const middle = (path.length - 1) / 2
  let found: { readonly point: OrbitPoint; readonly away: number } | null = null
  for (let i = 1; i < path.length; i++) {
    const [from, to] = [path[i - 1]!, path[i]!]
    if (from[2] < 0 === to[2] < 0 || to[2] > from[2] !== northward) continue
    const share = from[2] / (from[2] - to[2])
    const away = Math.abs(i - 1 + share - middle)
    if (found && found.away <= away) continue
    found = { point: [from[0] + (to[0] - from[0]) * share, from[1] + (to[1] - from[1]) * share, 0], away }
  }
  return found!.point
}

/** Where the Sun, the Earth and the Moon stand, seen in a frame that keeps the Sun in one place. */
export function getOrbitGeometry(instant: Date): OrbitGeometry {
  const { sun, sunLongitude, facingSun, moonAt } = getSunFrame(instant)
  const moon = moonAt(instant)
  const longer = Array.from({ length: PATH_POINTS + 2 * NODE_MARGIN + 1 }, (_, i) =>
    moonAt(new Date(instant.getTime() + ((i - NODE_MARGIN) / PATH_POINTS - 0.5) * SIDEREAL_MONTH_DAYS * MS_PER_DAY)),
  )
  const path = longer.slice(NODE_MARGIN, NODE_MARGIN + PATH_POINTS + 1)

  const byDistance = [...path].sort((a, b) => Math.hypot(...a) - Math.hypot(...b))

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
    time: instant.getTime(),
    moon,
    path,
    ascending: findCrossing(longer, true),
    descending: findCrossing(longer, false),
    nearest: byDistance[0]!,
    farthest: byDistance.at(-1)!,
    sunLongitude,
    inclination,
    nodeFromSun,
    sunToNode: Math.min(half, 180 - half),
    moonLatitude: Math.atan2(moon[2], Math.hypot(moon[0], moon[1])) * DEGREES,
    elongation: normalizeDegrees(Math.atan2(moon[1], moon[0]) * DEGREES),
    earthPole: fromEquator(0, 0, 1),
    greenwich: fromEquator(Math.cos(spin), Math.sin(spin), 0),
  }
}
