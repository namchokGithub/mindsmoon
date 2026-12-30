import {
  Body,
  Constellation,
  EclipticGeoMoon,
  EquatorFromVector,
  GeoMoon,
  GeoVector,
  RotateVector,
  Rotation_ECT_EQJ,
  Rotation_EQJ_ECT,
  Spherical,
  SearchSunLongitude,
  SphereFromVector,
  SunPosition,
  VectorFromSphere,
  type Vector,
} from 'astronomy-engine'
import figureLines from './constellation-lines.json'

const SIGNS = [
  'Aries',
  'Taurus',
  'Gemini',
  'Cancer',
  'Leo',
  'Virgo',
  'Libra',
  'Scorpio',
  'Sagittarius',
  'Capricorn',
  'Aquarius',
  'Pisces',
] as const
export type SignName = (typeof SIGNS)[number]

/** The tropical signs in order. Each spans 30° of the ecliptic, starting at the March equinox. */
export const TROPICAL_SIGNS: readonly SignName[] = SIGNS
export const SIGN_DEGREES = 30

export interface SignPosition {
  readonly sign: SignName
  /** Degrees into the sign, 0 up to but not including 30. */
  readonly degrees: number
}

export interface EclipticPosition {
  /** Degrees along the ecliptic from the March equinox of that date, 0 up to but not including 360. */
  readonly longitude: number
  /** Degrees north of the ecliptic. */
  readonly latitude: number
  /** The constellation behind it, by the boundaries of the International Astronomical Union. */
  readonly constellation: string
}

export interface ZodiacPositions {
  readonly moon: EclipticPosition
  readonly sun: EclipticPosition
}

/** Wraps an angle in degrees into 0 up to but not including 360. */
export function normalizeDegrees(angle: number): number {
  const turned = angle % 360
  // Adding 360 to a tiny negative angle rounds to 360 itself.
  return turned < 0 ? (turned + 360) % 360 : turned
}

export function toSignPosition(longitude: number): SignPosition {
  const angle = normalizeDegrees(longitude)
  const index = Math.floor(angle / SIGN_DEGREES)
  return { sign: SIGNS[index]!, degrees: angle - index * SIGN_DEGREES }
}

/** The engine defines the constellations on the J2000 equator. */
function constellationAt(j2000: Vector): string {
  const { ra, dec } = EquatorFromVector(j2000)
  return Constellation(ra, dec).name
}

/** Where the Moon and the Sun are along the zodiac, seen from the centre of the Earth. */
export function getZodiacPositions(instant: Date): ZodiacPositions {
  const moon = EclipticGeoMoon(instant)
  const sun = SunPosition(instant)
  return {
    moon: {
      longitude: normalizeDegrees(moon.lon),
      latitude: moon.lat,
      constellation: constellationAt(GeoMoon(instant)),
    },
    sun: {
      longitude: normalizeDegrees(sun.elon),
      latitude: sun.elat,
      constellation: constellationAt(GeoVector(Body.Sun, instant, true)),
    },
  }
}

export interface ConstellationSpan {
  readonly name: string
  /** Ecliptic longitude where the ecliptic enters it, in degrees. */
  readonly from: number
  /** Always more than `from`, so it can pass 360. */
  readonly to: number
}

const spanCache = new Map<number, readonly ConstellationSpan[]>()

/**
 * The constellations that the ecliptic crosses, in order from the March equinox. Their edges drift
 * past the signs by about 1.4° a century, so they are worked out once for each year.
 */
export function getEclipticConstellations(year: number): readonly ConstellationSpan[] {
  const known = spanCache.get(year)
  if (known) return known

  const time = new Date(Date.UTC(year, 6, 1))
  const toJ2000 = Rotation_ECT_EQJ(time)
  const at = (longitude: number) =>
    constellationAt(RotateVector(toJ2000, VectorFromSphere(new Spherical(0, longitude, 1), time)))

  const edges: { name: string; from: number }[] = []
  for (let degree = 0; degree < 360; degree++) {
    const next = at(degree + 1)
    if (at(degree) === next) continue
    let [before, after] = [degree, degree + 1]
    while (after - before > 0.001) {
      const middle = (before + after) / 2
      if (at(middle) === next) after = middle
      else before = middle
    }
    edges.push({ name: next, from: after })
  }
  const spans = edges.map(({ name, from }, i) => ({ name, from, to: edges[i + 1]?.from ?? edges[0]!.from + 360 }))
  spanCache.set(year, spans)
  return spans
}

/** A star on the ecliptic grid of a date, in degrees. */
export interface StarPosition {
  readonly longitude: number
  readonly latitude: number
}

export interface ConstellationFigure {
  readonly name: string
  /** Each line runs from star to star. */
  readonly lines: readonly (readonly StarPosition[])[]
}

const figureCache = new Map<number, readonly ConstellationFigure[]>()

/**
 * The traditional star figures of those constellations, at the real places of their stars. The figures
 * are a drawing habit, unlike the boundaries. Precession is included, the stars' own small motion is not.
 */
export function getConstellationFigures(year: number): readonly ConstellationFigure[] {
  const known = figureCache.get(year)
  if (known) return known
  const time = new Date(Date.UTC(year, 6, 1))
  const toDate = Rotation_EQJ_ECT(time)
  const figures = Object.entries(figureLines).map(([name, lines]) => ({
    name,
    lines: lines.map((line) =>
      line.map(([ra, dec]) => {
        const { lon, lat } = SphereFromVector(
          RotateVector(toDate, VectorFromSphere(new Spherical(dec!, ra!, 1), time)),
        )
        return { longitude: normalizeDegrees(lon), latitude: lat }
      }),
    ),
  }))
  figureCache.set(year, figures)
  return figures
}

/** When the Sun enters and leaves a sign: its passage in progress, or else the one that begins in that year. */
export function getSunPassage(sign: SignName, instant: Date): { enters: Date; leaves: Date } {
  const start = SIGNS.indexOf(sign) * SIGN_DEGREES
  const search = (longitude: number, from: Date) => {
    const found = SearchSunLongitude(normalizeDegrees(longitude), from, 370)
    if (!found) throw new Error(`The Sun does not reach ${longitude}° within a year of ${from.toISOString()}`)
    return found.date
  }
  const beginningIn = (year: number) => {
    const enters = search(start, new Date(Date.UTC(year, 0, 1)))
    return { enters, leaves: search(start + SIGN_DEGREES, enters) }
  }
  const year = instant.getUTCFullYear()
  const earlier = beginningIn(year - 1)
  return earlier.leaves >= instant ? earlier : beginningIn(year)
}
