import {
  Body,
  GeoMoon,
  GeoVector,
  KM_PER_AU,
  RotateVector,
  Rotation_EQJ_EQD,
  RotationAxis,
  SearchLunarEclipse,
  type Vector,
} from 'astronomy-engine'
import { MAX_YEAR, MIN_YEAR } from './calendar-date'
import { getYearEvents, type EclipseType } from './events'

const SUN_RADIUS_KM = 695_700
/** Earth's mean radius with the 88 km that the engine adds, because the atmosphere widens the shadow. */
const SHADOW_RADIUS_KM = 6_459
const MOON_RADIUS_KM = 1_737.4
const MS_PER_MINUTE = 60_000
const MS_PER_DAY = 86_400_000
const DEGREES = 180 / Math.PI

/** The Earth's shadow where the Moon crosses it, in degrees as seen from the centre of the Earth. */
export interface ShadowView {
  /** The centre of the Moon from the centre of the shadow. */
  readonly east: number
  readonly north: number
  readonly moonRadius: number
  readonly umbraRadius: number
  readonly penumbraRadius: number
}

export function getShadowView(instant: Date): ShadowView {
  const toEquatorOfDate = Rotation_EQJ_EQD(instant)
  const sun = RotateVector(toEquatorOfDate, GeoVector(Body.Sun, instant, true))
  const moon = RotateVector(toEquatorOfDate, GeoMoon(instant))
  const sunDistance = sun.Length()
  // The axis of the shadow points away from the Sun.
  const [x, y, z] = [-sun.x / sunDistance, -sun.y / sunDistance, -sun.z / sunDistance]
  const across = Math.hypot(x, y)
  const dot = (a: Vector, bx: number, by: number, bz: number) => a.x * bx + a.y * by + a.z * bz
  const along = dot(moon, x, y, z) * KM_PER_AU
  const east = dot(moon, -y / across, x / across, 0) * KM_PER_AU
  const north = dot(moon, (-z * x) / across, (-z * y) / across, across) * KM_PER_AU

  // Tangents to the Sun and the Earth bound both cones.
  const share = along / (sunDistance * KM_PER_AU)
  const umbra = SHADOW_RADIUS_KM - share * (SUN_RADIUS_KM - SHADOW_RADIUS_KM)
  const penumbra = SHADOW_RADIUS_KM + share * (SUN_RADIUS_KM + SHADOW_RADIUS_KM)
  const angle = (km: number) => Math.atan2(km, along) * DEGREES
  return {
    east: angle(east),
    north: angle(north),
    moonRadius: angle(MOON_RADIUS_KM),
    umbraRadius: angle(umbra),
    penumbraRadius: angle(penumbra),
  }
}

/** How far the north pole of the Moon leans from north in the sky toward the east, in degrees. */
export function getNorthAngle(instant: Date): number {
  const toEquatorOfDate = Rotation_EQJ_EQD(instant)
  const moon = RotateVector(toEquatorOfDate, GeoMoon(instant))
  const pole = RotateVector(toEquatorOfDate, RotationAxis(Body.Moon, instant).north)
  const across = Math.hypot(moon.x, moon.y)
  const distance = moon.Length()
  const east = (pole.y * moon.x - pole.x * moon.y) / across
  const north = pole.z * (across / distance) - ((pole.x * moon.x + pole.y * moon.y) / across) * (moon.z / distance)
  return Math.atan2(east, north) * DEGREES
}

/**
 * The share of the Sun that a place in the penumbra still sees. `depth` runs from 0 at the outer edge
 * to 1 at the umbra. The edge of the Earth counts as straight, because it is far wider than the Sun.
 */
export function sunlightShare(depth: number): number {
  const edge = 2 * Math.min(Math.max(depth, 0), 1) - 1
  return (Math.acos(edge) - edge * Math.sqrt(1 - edge * edge)) / Math.PI
}

/** The share of the Moon's diameter inside a shadow. Negative while the Moon is clear of it. */
export function shadowMagnitude({ east, north, moonRadius }: ShadowView, shadowRadius: number): number {
  return (shadowRadius + moonRadius - Math.hypot(east, north)) / (2 * moonRadius)
}

export type ContactKind =
  | 'penumbral-begins'
  | 'partial-begins'
  | 'total-begins'
  | 'greatest'
  | 'total-ends'
  | 'partial-ends'
  | 'penumbral-ends'

export interface Contact {
  readonly kind: ContactKind
  readonly time: Date
}

/** Calculated from the geometry of the shadow. Nothing here is an observation. */
export interface LunarEclipse {
  readonly type: EclipseType
  readonly peak: Date
  /** In order of time, from the first touch of the penumbra to the last. */
  readonly contacts: readonly Contact[]
  /** Whole length of each stage, or zero for one that does not happen. */
  readonly minutes: { readonly penumbral: number; readonly partial: number; readonly total: number }
  readonly umbralMagnitude: number
  readonly penumbralMagnitude: number
}

const cache = new Map<number, LunarEclipse>()

/** Works out the stages of an eclipse from the peak that `getYearEvents` gives. */
export function getEclipse(peak: Date): LunarEclipse {
  const known = cache.get(peak.getTime())
  if (known) return known
  const { kind, sd_penum, sd_partial, sd_total } = SearchLunarEclipse(new Date(peak.getTime() - MS_PER_DAY))
  const at = (contact: ContactKind, minutes: number): Contact => ({
    kind: contact,
    time: new Date(peak.getTime() + minutes * MS_PER_MINUTE),
  })
  const contacts = [
    at('penumbral-begins', -sd_penum),
    ...(sd_partial ? [at('partial-begins', -sd_partial)] : []),
    ...(sd_total ? [at('total-begins', -sd_total)] : []),
    at('greatest', 0),
    ...(sd_total ? [at('total-ends', sd_total)] : []),
    ...(sd_partial ? [at('partial-ends', sd_partial)] : []),
    at('penumbral-ends', sd_penum),
  ]
  const view = getShadowView(peak)
  const eclipse: LunarEclipse = {
    type: kind as EclipseType,
    peak,
    contacts,
    minutes: { penumbral: 2 * sd_penum, partial: 2 * sd_partial, total: 2 * sd_total },
    umbralMagnitude: shadowMagnitude(view, view.umbraRadius),
    penumbralMagnitude: shadowMagnitude(view, view.penumbraRadius),
  }
  cache.set(peak.getTime(), eclipse)
  return eclipse
}

const startOf = ({ contacts }: LunarEclipse) => contacts[0]!.time
const endOf = ({ contacts }: LunarEclipse) => contacts.at(-1)!.time

export const isDuring = (eclipse: LunarEclipse, instant: Date) =>
  instant >= startOf(eclipse) && instant <= endOf(eclipse)

export interface PathPoint {
  readonly time: number
  readonly east: number
  readonly north: number
}

const PATH_MINUTES = 10

/** Calculated places of the Moon through the eclipse, evenly spaced in time. */
export function getEclipsePath(eclipse: LunarEclipse): readonly PathPoint[] {
  const [start, end] = [startOf(eclipse).getTime(), endOf(eclipse).getTime()]
  const steps = Math.ceil((end - start) / (PATH_MINUTES * MS_PER_MINUTE))
  return Array.from({ length: steps + 1 }, (_, i) => {
    const time = start + ((end - start) * i) / steps
    const { east, north } = getShadowView(new Date(time))
    return { time, east, north }
  })
}

export type EclipseStage = 'Penumbral' | 'Partial' | 'Total'

/** What each contact starts. The greatest eclipse changes nothing. */
const STARTS: Record<ContactKind, EclipseStage | null | undefined> = {
  'penumbral-begins': 'Penumbral',
  'partial-begins': 'Partial',
  'total-begins': 'Total',
  greatest: undefined,
  'total-ends': 'Partial',
  'partial-ends': 'Penumbral',
  'penumbral-ends': null,
}

/** The stage in progress, or null while the Moon is outside the shadow. */
export function stageAt({ contacts }: LunarEclipse, instant: Date): EclipseStage | null {
  let stage: EclipseStage | null = null
  for (const { kind, time } of contacts) {
    // The last touch still belongs to the eclipse, as in `isDuring`.
    if (time > instant || (kind === 'penumbral-ends' && time.getTime() === instant.getTime())) break
    const started = STARTS[kind]
    if (started !== undefined) stage = started
  }
  return stage
}

function peaksAround(year: number): Date[] {
  return [year - 1, year, year + 1]
    .filter((candidate) => candidate >= MIN_YEAR && candidate <= MAX_YEAR)
    .flatMap((candidate) => getYearEvents(candidate).all)
    .filter((event) => event.kind === 'lunar-eclipse')
    .map((event) => event.time)
}

export interface EclipseChoice {
  /** The eclipse in progress, or the next one. The last of the range has no successor. */
  readonly shown: LunarEclipse
  /** Peaks before and after the moment, leaving out an eclipse in progress. */
  readonly previous: Date | null
  readonly next: Date | null
}

/** Picks the eclipse to show for a moment. */
export function chooseEclipse(instant: Date): EclipseChoice {
  const peaks = peaksAround(instant.getFullYear())
  const found = peaks.findIndex((peak) => endOf(getEclipse(peak)) >= instant)
  const index = found < 0 ? peaks.length - 1 : found
  const shown = getEclipse(peaks[index]!)
  const after = !isDuring(shown, instant) && shown.peak < instant
  const before = !isDuring(shown, instant) && shown.peak > instant
  return {
    shown,
    previous: (after ? shown.peak : peaks[index - 1]) ?? null,
    next: (before ? shown.peak : peaks[index + 1]) ?? null,
  }
}
