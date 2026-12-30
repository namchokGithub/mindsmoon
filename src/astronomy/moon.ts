import {
  Body,
  GeoMoon,
  HelioVector,
  Illumination,
  KM_PER_AU,
  MoonPhase,
  RotationAxis,
  SearchMoonPhase,
  type Vector,
} from 'astronomy-engine'
import { daysInMonth, localInstant, type CalendarDate } from './calendar-date'

const PHASE_NAMES = [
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

export interface MoonDetails {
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
  /** The point facing Earth. It wanders with libration. */
  readonly subEarth: SurfacePoint
  /** The point facing the Sun. It decides which half is lit. */
  readonly subSolar: SurfacePoint
}

const MS_PER_DAY = 86_400_000
const DEGREES = 180 / Math.PI
/** Longer than any lunation, so a search always finds its phase. */
const SEARCH_DAYS = 30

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

const monthCache = new Map<number, readonly DayPhase[]>()

/** Phases for each day of a month. The same array comes back on every call. */
export function getMonthPhases(year: number, month: number): readonly DayPhase[] {
  // Keyed by instant, so a change of system timezone never serves stale days.
  const key = localInstant({ year, month, day: 1 }, 12).getTime()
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

function searchPhase(longitude: number, from: Date, days: number): Date {
  const found = SearchMoonPhase(longitude, from, days)
  if (!found) throw new Error(`No lunar phase ${longitude}° within ${days} days of ${from.toISOString()}`)
  return found.date
}

/**
 * Age and distance are taken at local noon. Upcoming phases are counted from local midnight, so a
 * full moon earlier on the selected day still shows as that day's full moon.
 */
export function getMoonDetails(date: CalendarDate): MoonDetails {
  const noon = localInstant(date, 12)
  const midnight = localInstant(date, 0)
  return {
    ageDays: (noon.getTime() - searchPhase(0, noon, -SEARCH_DAYS).getTime()) / MS_PER_DAY,
    distanceKm: GeoMoon(noon).Length() * KM_PER_AU,
    nextFullMoon: searchPhase(180, midnight, SEARCH_DAYS),
    nextNewMoon: searchPhase(0, midnight, SEARCH_DAYS),
  }
}

export function getMoonOrientation(instant: Date): MoonOrientation {
  const moonFromEarth = GeoMoon(instant)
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

  return { subEarth: surfacePointFacing(moonFromEarth), subSolar: surfacePointFacing(moonFromSun) }
}
