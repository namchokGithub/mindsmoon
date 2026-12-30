import {
  ApsisKind,
  EclipseKind,
  GeoMoon,
  KM_PER_AU,
  NextLunarApsis,
  NextLunarEclipse,
  NextMoonQuarter,
  SearchLunarApsis,
  SearchLunarEclipse,
  SearchMoonQuarter,
  type Apsis,
} from 'astronomy-engine'
import { localInstant, toCalendarDate } from './calendar-date'
import { localTimeZone } from './time-zone'

const QUARTERS = ['new-moon', 'first-quarter', 'full-moon', 'last-quarter'] as const

export type EclipseType = 'penumbral' | 'partial' | 'total'

/** A calculated event. Nothing here is an observation. */
export type LunarEvent =
  | { readonly kind: (typeof QUARTERS)[number]; readonly time: Date }
  | { readonly kind: 'lunar-eclipse'; readonly time: Date; readonly eclipse: EclipseType }
  | {
      readonly kind: 'perigee' | 'apogee' | 'supermoon' | 'micromoon'
      readonly time: Date
      readonly distanceKm: number
    }
export type EventKind = LunarEvent['kind']

/**
 * A full moon is a supermoon when its distance lies within the nearest 10% of the range between
 * the perigee and apogee next to it, and a micromoon within the farthest 10%. The first is Richard
 * Nolle's 90% rule as Fred Espenak applies it, orbit by orbit. The second mirrors it. Astronomers
 * have no official definition of either.
 */
const NEAR_SHARE = 0.1

const MS_PER_DAY = 86_400_000
/** Longer than one orbit, so each full moon has an apsis of both kinds near it. */
const MARGIN_DAYS = 30

function nearest(apsides: readonly Apsis[], kind: ApsisKind, time: Date): number {
  let best: Apsis | undefined
  const gap = (apsis: Apsis) => Math.abs(apsis.time.date.getTime() - time.getTime())
  for (const apsis of apsides) if (apsis.kind === kind && (!best || gap(apsis) < gap(best))) best = apsis
  return best!.dist_km
}

function computeYear(year: number): readonly LunarEvent[] {
  const start = localInstant({ year, month: 1, day: 1 }, 0)
  const end = localInstant({ year: year + 1, month: 1, day: 1 }, 0)
  const inYear = (time: Date) => time >= start && time < end
  // A search can land just before the instant it starts from, so start early and filter.
  const searchStart = new Date(start.getTime() - MARGIN_DAYS * MS_PER_DAY)
  const events: LunarEvent[] = []

  const apsides: Apsis[] = []
  const lastApsis = end.getTime() + MARGIN_DAYS * MS_PER_DAY
  for (
    let apsis = SearchLunarApsis(searchStart);
    apsis.time.date.getTime() < lastApsis;
    apsis = NextLunarApsis(apsis)
  ) {
    apsides.push(apsis)
    const kind = apsis.kind === ApsisKind.Pericenter ? 'perigee' : 'apogee'
    if (inYear(apsis.time.date)) events.push({ kind, time: apsis.time.date, distanceKm: apsis.dist_km })
  }

  for (let quarter = SearchMoonQuarter(searchStart); quarter.time.date < end; quarter = NextMoonQuarter(quarter)) {
    const time = quarter.time.date
    if (!inYear(time)) continue
    const kind = QUARTERS[quarter.quarter]!
    events.push({ kind, time })
    if (kind !== 'full-moon') continue
    const distanceKm = GeoMoon(time).Length() * KM_PER_AU
    const perigee = nearest(apsides, ApsisKind.Pericenter, time)
    const apogee = nearest(apsides, ApsisKind.Apocenter, time)
    const share = (distanceKm - perigee) / (apogee - perigee)
    if (share <= NEAR_SHARE) events.push({ kind: 'supermoon', time, distanceKm })
    if (share >= 1 - NEAR_SHARE) events.push({ kind: 'micromoon', time, distanceKm })
  }

  for (let eclipse = SearchLunarEclipse(searchStart); eclipse.peak.date < end; eclipse = NextLunarEclipse(eclipse.peak)) {
    if (!inYear(eclipse.peak.date)) continue
    const type =
      eclipse.kind === EclipseKind.Total ? 'total' : eclipse.kind === EclipseKind.Partial ? 'partial' : 'penumbral'
    events.push({ kind: 'lunar-eclipse', time: eclipse.peak.date, eclipse: type })
  }

  return events.sort((a, b) => a.time.getTime() - b.time.getTime())
}

interface YearEvents {
  readonly all: readonly LunarEvent[]
  /** Keyed by month × 100 + day. */
  readonly byDay: ReadonlyMap<number, readonly LunarEvent[]>
}

const yearCache = new Map<string, YearEvents>()

/** Events in a calendar year of the browser timezone, in order of time. */
export function getYearEvents(year: number): YearEvents {
  const key = `${localTimeZone()} ${year}`
  let events = yearCache.get(key)
  if (!events) {
    const all = computeYear(year)
    const byDay = new Map<number, LunarEvent[]>()
    for (const event of all) {
      const { month, day } = toCalendarDate(event.time)
      const list = byDay.get(month * 100 + day)
      if (list) list.push(event)
      else byDay.set(month * 100 + day, [event])
    }
    events = { all, byDay }
    yearCache.set(key, events)
  }
  return events
}
