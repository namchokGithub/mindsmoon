import { useEffect, useState } from 'react'
import type { CalendarView } from './components/Calendar'
import type { Place } from './places'
import { INTERVALS, SPEEDS, type Interval, type Speed } from './playback'

/** Choices worth keeping between visits. They stay in this browser. */
export interface Preferences {
  readonly view: CalendarView
  readonly thai: boolean
  /** Shows zodiac signs and what astrology says about them. */
  readonly astrology: boolean
  /** Shows the flat Moon instead of the 3D one, which is a large download. */
  readonly simpleMoon: boolean
  readonly music: boolean
  /** Opens with the welcome instead of the explorer. */
  readonly welcome: boolean
  readonly interval: Interval
  readonly speed: Speed
  /** Null follows the browser timezone. */
  readonly place: Place | null
}

const KEY = 'mindsmoon'
export const DEFAULTS: Preferences = { view: 'month', thai: false, astrology: true, simpleMoon: false, music: true, welcome: true, interval: 'day', speed: 8, place: null }

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null

function parsePlace(value: unknown): Place | null {
  if (!isRecord(value) || typeof value.name !== 'string' || !isRecord(value.coordinates)) return null
  const { latitude, longitude } = value.coordinates
  if (typeof latitude !== 'number' || typeof longitude !== 'number') return null
  if (!(Math.abs(latitude) <= 90) || !(Math.abs(longitude) <= 180)) return null
  const place = { name: value.name, coordinates: { latitude, longitude } }
  if (typeof value.timeZone !== 'string') return place
  try {
    new Intl.DateTimeFormat('en', { timeZone: value.timeZone })
    return { ...place, timeZone: value.timeZone }
  } catch {
    return place
  }
}

/** Reads stored text field by field, because an older version or the user may have written it. */
export function parsePreferences(text: string | null): Preferences {
  let stored: unknown
  try {
    stored = JSON.parse(text ?? '')
  } catch {
    return DEFAULTS
  }
  if (!isRecord(stored)) return DEFAULTS
  return {
    view: stored.view === 'year' ? 'year' : 'month',
    thai: stored.thai === true,
    astrology: stored.astrology !== false,
    simpleMoon: stored.simpleMoon === true,
    music: stored.music !== false,
    welcome: stored.welcome !== false,
    interval: INTERVALS.find((interval) => interval === stored.interval) ?? DEFAULTS.interval,
    speed: SPEEDS.find((speed) => speed === stored.speed) ?? DEFAULTS.speed,
    place: parsePlace(stored.place),
  }
}

function read(): Preferences {
  try {
    return parsePreferences(localStorage.getItem(KEY))
  } catch {
    return DEFAULTS
  }
}

export function usePreferences(): [Preferences, (change: Partial<Preferences>) => void] {
  const [preferences, setPreferences] = useState(read)
  useEffect(() => {
    try {
      localStorage.setItem(KEY, JSON.stringify(preferences))
    } catch {
      // Storage can be full or blocked. The choice still holds until the page closes.
    }
  }, [preferences])
  // Builds on the latest value, because a location can arrive long after it was asked for.
  const update = (change: Partial<Preferences>) => setPreferences((latest) => ({ ...latest, ...change }))
  return [preferences, update]
}
