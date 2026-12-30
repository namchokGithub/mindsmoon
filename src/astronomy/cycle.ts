import { ApsisKind, Body, GeoMoon, Illumination, KM_PER_AU, NextLunarApsis, SearchLunarApsis } from 'astronomy-engine'
import { PHASE_NAMES, SEARCH_DAYS, searchPhase, type PhaseName } from './moon'

export interface CyclePhase {
  readonly name: PhaseName
  /** The principal phases happen at this instant. The four between them are at their middle. */
  readonly time: Date
  readonly illumination: number
  readonly waxing: boolean
}

export interface CycleSample {
  readonly time: Date
  /** Illuminated fraction, 0 to 1. */
  readonly illumination: number
  readonly distanceKm: number
}

export interface CycleApsis {
  readonly kind: 'perigee' | 'apogee'
  readonly time: Date
  readonly distanceKm: number
}

/** One lunation, from a new moon to the next. */
export interface LunarCycle {
  readonly start: Date
  readonly end: Date
  /** Eight phases, beginning with the new moon at the start. */
  readonly phases: readonly CyclePhase[]
  /** Evenly spaced, including both ends. */
  readonly samples: readonly CycleSample[]
  readonly apsides: readonly CycleApsis[]
}

const MS_PER_DAY = 86_400_000
const SAMPLES = 120

export function sampleMoon(time: Date): CycleSample {
  return {
    time,
    illumination: Illumination(Body.Moon, time).phase_fraction,
    distanceKm: GeoMoon(time).Length() * KM_PER_AU,
  }
}

function computeCycle(start: Date): LunarCycle {
  // Starting a day in keeps the search from finding the same new moon again.
  const later = new Date(start.getTime() + MS_PER_DAY)
  const end = searchPhase(0, later, SEARCH_DAYS)
  const phases = PHASE_NAMES.map((name, i) => {
    const time = i === 0 ? start : searchPhase(i * 45, later, SEARCH_DAYS)
    return { name, time, illumination: sampleMoon(time).illumination, waxing: i < 4 }
  })
  const step = (end.getTime() - start.getTime()) / SAMPLES
  const samples = Array.from({ length: SAMPLES + 1 }, (_, i) => sampleMoon(new Date(start.getTime() + i * step)))

  const apsides: CycleApsis[] = []
  // A search can land just before the instant it starts from, so start early and filter.
  let apsis = SearchLunarApsis(new Date(start.getTime() - MS_PER_DAY))
  for (; apsis.time.date < end; apsis = NextLunarApsis(apsis)) {
    if (apsis.time.date < start) continue
    const kind = apsis.kind === ApsisKind.Pericenter ? 'perigee' : 'apogee'
    apsides.push({ kind, time: apsis.time.date, distanceKm: apsis.dist_km })
  }
  return { start, end, phases, samples, apsides }
}

let latest: LunarCycle | undefined

/** The lunation that an instant belongs to. Repeated calls within it return the same object. */
export function getLunarCycle(instant: Date): LunarCycle {
  if (latest && instant >= latest.start && instant < latest.end) return latest
  // At the exact moment of a new moon, rounding decides which side of it the search starts on.
  const settled = new Date(instant.getTime() + 60_000)
  latest = computeCycle(searchPhase(0, settled, -SEARCH_DAYS))
  return latest
}
