import { Body, Equator, Horizon, Observer, SearchRiseSet } from 'astronomy-engine'
import type { CalendarDate } from './calendar-date'
import { startOfZonedDay } from './time-zone'

/** Degrees, north and east positive. */
export interface Coordinates {
  readonly latitude: number
  readonly longitude: number
}

export interface SkyPosition {
  /** Degrees above the horizon, including atmospheric refraction. Negative while the Moon is down. */
  readonly altitude: number
  /** Degrees clockwise from north. */
  readonly azimuth: number
}

/** The Moon can miss a rise or a set on any day, and near the poles it can miss both. */
export type RiseSet =
  | { readonly kind: 'crosses'; readonly rise: Date | null; readonly set: Date | null }
  | { readonly kind: 'always-up' }
  | { readonly kind: 'always-down' }

export function toObserver({ latitude, longitude }: Coordinates): Observer {
  return new Observer(latitude, longitude, 0)
}

export function getSkyPosition(instant: Date, place: Coordinates): SkyPosition {
  const observer = toObserver(place)
  const { ra, dec } = Equator(Body.Moon, instant, observer, true, true)
  const { altitude, azimuth } = Horizon(instant, observer, ra, dec, 'normal')
  return { altitude, azimuth }
}

/** Moonrise and moonset during a civil day in the given timezone. */
export function getRiseSet(date: CalendarDate, place: Coordinates, timeZone?: string): RiseSet {
  const start = startOfZonedDay(date, timeZone)
  const end = startOfZonedDay({ ...date, day: date.day + 1 }, timeZone)
  const days = (end.getTime() - start.getTime()) / 86_400_000
  const search = (direction: 1 | -1) =>
    SearchRiseSet(Body.Moon, toObserver(place), direction, start, days)?.date ?? null
  const rise = search(1)
  const set = search(-1)
  if (rise || set) return { kind: 'crosses', rise, set }
  return { kind: getSkyPosition(start, place).altitude > 0 ? 'always-up' : 'always-down' }
}
