import {
  Body,
  GeoMoon,
  HelioVector,
  Illumination,
  KM_PER_AU,
  MoonPhase,
  ObserverVector,
  RotateVector,
  RotationAxis,
  Rotation_HOR_EQJ,
  SearchMoonPhase,
  Vector,
} from 'astronomy-engine'
import { daysInMonth, localInstant, toCalendarDate, type CalendarDate } from './calendar-date'
import { toObserver, type Coordinates } from './observer'
import { localTimeZone } from './time-zone'

export const PHASE_NAMES = [
  'New moon',
  'Waxing crescent',
  'First quarter',
  'Waxing gibbous',
  'Full moon',
  'Waning gibbous',
  'Last quarter',
  'Waning crescent',
] as const
export type PhaseName = (typeof PHASE_NAMES)[number]

/** Everything a calendar cell needs. */
export interface DayPhase {
  readonly date: CalendarDate
  readonly name: PhaseName
  /** Illuminated fraction of the disc at local noon, 0 to 1. */
  readonly illumination: number
  readonly waxing: boolean
}

/** The Moon at one instant. */
export interface MoonState {
  /** Illuminated fraction of the disc, 0 to 1. */
  readonly illumination: number
  readonly waxing: boolean
  readonly ageDays: number
  readonly distanceKm: number
  readonly nextFullMoon: Date
  readonly nextNewMoon: Date
}

/** Selenographic coordinates in degrees, longitude positive toward Mare Crisium. */
export interface SurfacePoint {
  readonly longitude: number
  readonly latitude: number
}

export interface MoonOrientation {
  /** The point facing the viewer. It wanders with libration. */
  readonly subEarth: SurfacePoint
  /** The point facing the Sun. It decides which half is lit. */
  readonly subSolar: SurfacePoint
  /** Clockwise tilt of lunar north from the top of the view, in degrees. */
  readonly roll: number
}

const MS_PER_DAY = 86_400_000
const DEGREES = 180 / Math.PI
/** Longer than any lunation, so a search always finds its phase. */
export const SEARCH_DAYS = 30

/**
 * Names the phase of a civil day. A day that contains the exact instant of a principal phase
 * takes that name, and every other day takes the name of the interval it falls in.
 */
function phaseNameBetween(startLongitude: number, endLongitude: number): PhaseName {
  const startQuarter = Math.floor(startLongitude / 90)
  const endQuarter = Math.floor(endLongitude / 90)
  const index = startQuarter === endQuarter ? startQuarter * 2 + 1 : endQuarter * 2
  return PHASE_NAMES[index]!
}

function computeMonth(year: number, month: number): readonly DayPhase[] {
  const days: DayPhase[] = []
  let start = MoonPhase(localInstant({ year, month, day: 1 }, 0))
  for (let day = 1; day <= daysInMonth(year, month); day++) {
    const date = { year, month, day }
    const noon = localInstant(date, 12)
    const end = MoonPhase(localInstant({ year, month, day: day + 1 }, 0))
    days.push({
      date,
      name: phaseNameBetween(start, end),
      illumination: Illumination(Body.Moon, noon).phase_fraction,
      waxing: MoonPhase(noon) < 180,
    })
    start = end
  }
  return days
}

const monthCache = new Map<string, readonly DayPhase[]>()

/** Phases for each day of a month. The same array comes back on every call. */
export function getMonthPhases(year: number, month: number): readonly DayPhase[] {
  // The timezone can change while the page is open.
  const key = `${localTimeZone()} ${year}-${month}`
  let days = monthCache.get(key)
  if (!days) {
    days = computeMonth(year, month)
    monthCache.set(key, days)
  }
  return days
}

export function getDayPhase(date: CalendarDate): DayPhase {
  return getMonthPhases(date.year, date.month)[date.day - 1]!
}

/** The first time from `from` that the Moon stands `longitude` degrees east of the Sun. Negative days search back. */
export function searchPhase(longitude: number, from: Date, days: number): Date {
  const found = SearchMoonPhase(longitude, from, days)
  if (!found) throw new Error(`No lunar phase ${longitude}° within ${days} days of ${from.toISOString()}`)
  return found.date
}

/**
 * Upcoming phases are counted from local midnight, so a full moon earlier on the same day still
 * shows as that day's full moon.
 */
export function getMoonState(instant: Date): MoonState {
  const midnight = localInstant(toCalendarDate(instant), 0)
  // At the exact moment of a new moon, rounding decides which side of it the search starts on.
  const settled = new Date(instant.getTime() + 60_000)
  const lastNewMoon = searchPhase(0, settled, -SEARCH_DAYS)
  return {
    illumination: Illumination(Body.Moon, instant).phase_fraction,
    waxing: MoonPhase(settled) < 180,
    ageDays: Math.max(instant.getTime() - lastNewMoon.getTime(), 0) / MS_PER_DAY,
    distanceKm: GeoMoon(instant).Length() * KM_PER_AU,
    nextFullMoon: searchPhase(180, midnight, SEARCH_DAYS),
    nextNewMoon: searchPhase(0, midnight, SEARCH_DAYS),
  }
}

/**
 * How the Moon is turned and lit. Seen from the centre of the Earth with lunar north up, or, given
 * a place, as it hangs in that place's sky with the zenith up.
 */
export function getMoonOrientation(instant: Date, place?: Coordinates): MoonOrientation {
  const geocentric = GeoMoon(instant)
  let moonFromViewer = geocentric
  let zenith: Vector | undefined
  if (place) {
    const observer = toObserver(place)
    const viewer = ObserverVector(instant, observer, false)
    moonFromViewer = new Vector(
      geocentric.x - viewer.x,
      geocentric.y - viewer.y,
      geocentric.z - viewer.z,
      geocentric.t,
    )
    // Not the direction of `viewer`: the Earth is flattened, so that is up to 0.2° off the zenith.
    zenith = RotateVector(Rotation_HOR_EQJ(instant, observer), new Vector(0, 0, 1, geocentric.t))
  }
  const moonFromSun = HelioVector(Body.Moon, instant)
  const axis = RotationAxis(Body.Moon, instant)

  // Body-fixed frame per the IAU convention: the prime meridian lies `spin` degrees east of the
  // point where the lunar equator ascends through the J2000 equator, at right ascension ra + 90°.
  const { x: px, y: py, z: pz } = axis.north
  const ra = (axis.ra * 15) / DEGREES
  const spin = axis.spin / DEGREES
  const node = [-Math.sin(ra), Math.cos(ra), 0] as const
  const quarter = [py * node[2] - pz * node[1], pz * node[0] - px * node[2], px * node[1] - py * node[0]] as const

  const surfacePointFacing = (awayFromTarget: Vector): SurfacePoint => {
    const length = awayFromTarget.Length()
    const x = -awayFromTarget.x / length
    const y = -awayFromTarget.y / length
    const z = -awayFromTarget.z / length
    const alongNode = x * node[0] + y * node[1] + z * node[2]
    const alongQuarter = x * quarter[0] + y * quarter[1] + z * quarter[2]
    const longitude = (Math.atan2(alongQuarter, alongNode) - spin) * DEGREES
    return {
      longitude: longitude - 360 * Math.round(longitude / 360),
      latitude: Math.asin(x * px + y * py + z * pz) * DEGREES,
    }
  }

  return {
    subEarth: surfacePointFacing(moonFromViewer),
    subSolar: surfacePointFacing(moonFromSun),
    roll: zenith ? clockwiseAngle(moonFromViewer, zenith, axis.north) * DEGREES : 0,
  }
}

/** Angle from `up` to `target` as they appear to someone looking along `sight`. */
function clockwiseAngle(sight: Vector, up: Vector, target: Vector): number {
  const dot = (a: Vector, b: Vector) => a.x * b.x + a.y * b.y + a.z * b.z
  const tripleProduct =
    sight.x * (up.y * target.z - up.z * target.y) +
    sight.y * (up.z * target.x - up.x * target.z) +
    sight.z * (up.x * target.y - up.y * target.x)
  const length = sight.Length()
  return Math.atan2(tripleProduct / length, dot(up, target) - (dot(up, sight) * dot(target, sight)) / length ** 2)
}
