import { useEffect, useRef, useState } from 'react'
import type { Coordinates } from '../astronomy/observer'
import { formatTimeZone } from '../format'
import { CITIES, formatCoordinates, type Place } from '../places'
import { TextButton } from './controls'
import { Picker } from './Picker'
import { Sheet } from './Sheet'

const BY_COORDINATES = 'coordinates'
const CITY_OPTIONS = CITIES.map(({ name }) => ({ value: name, text: name }))
const MINUTE_OPTIONS = Array.from({ length: 60 }, (_, i) => ({ value: i, text: `${i}′` }))
const degreeOptions = (max: number) => Array.from({ length: max + 1 }, (_, i) => ({ value: i, text: `${i}°` }))

const LOCATION_ERRORS: Record<number, string> = {
  1: 'Location access is off for this page. Allow it in the browser’s site settings, or choose a place below.',
  2: 'This device could not find its location. Choose a place below.',
  3: 'Finding the location took too long. Try again, or choose a place below.',
}

interface PlaceSheetProps {
  place: Place | null
  /** True when the place comes from the browser timezone. */
  guessed: boolean
  timeZone: string
  onChange: (place: Place | null) => void
  onClose: () => void
}

export function PlaceSheet({ place, guessed, timeZone, onChange, onClose }: PlaceSheetProps) {
  const [status, setStatus] = useState('')
  const coordinates = place?.coordinates ?? { latitude: 0, longitude: 0 }
  /** Counts choices, so a late location answer never replaces a newer one or arrives after closing. */
  const choices = useRef(0)
  useEffect(
    () => () => {
      choices.current++
    },
    [],
  )
  const choose = (next: Place | null) => {
    choices.current++
    setStatus('')
    onChange(next)
  }
  const setCoordinates = (next: Coordinates) => choose({ name: formatCoordinates(next), coordinates: next })

  const locate = () => {
    if (!('geolocation' in navigator)) {
      setStatus('This browser cannot share a location. Choose a place below.')
      return
    }
    setStatus('Finding your location…')
    const asked = ++choices.current
    navigator.geolocation.getCurrentPosition(
      ({ coords }) => {
        if (choices.current !== asked) return
        // About a kilometre. More would not change any value shown, so it is not kept.
        const round = (value: number) => Math.round(value * 100) / 100
        choose({
          name: 'your location',
          coordinates: { latitude: round(coords.latitude), longitude: round(coords.longitude) },
        })
      },
      (error) => {
        if (choices.current === asked) setStatus(LOCATION_ERRORS[error.code] ?? LOCATION_ERRORS[2]!)
      },
      { timeout: 15_000, maximumAge: 600_000 },
    )
  }

  return (
    <Sheet title="Your place" onClose={onClose}>
      <p className="text-sm text-primary">
        {place ? `Showing the sky from ${place.name}.` : 'No place chosen yet.'}{' '}
        {guessed && `Picked from your timezone, ${formatTimeZone(timeZone)}.`}
      </p>
      <div className="mt-2 -ml-3 flex flex-wrap">
        <TextButton onClick={locate}>Use my location</TextButton>
        {!guessed && <TextButton onClick={() => choose(null)}>Follow my timezone</TextButton>}
      </div>
      <p role="status" className="text-sm text-primary">
        {status}
      </p>

      <h3 className="mt-4 mb-1 type-heading text-sm">City</h3>
      <div className="relative -ml-2">
        <Picker
          label="City"
          columns={2}
          value={CITIES.some(({ name }) => name === place?.name) ? place!.name : BY_COORDINATES}
          options={[{ value: BY_COORDINATES, text: 'None' }, ...CITY_OPTIONS]}
          onChange={(name) => {
            const city = CITIES.find((option) => option.name === name)
            if (city) choose(city)
            else setCoordinates(coordinates)
          }}
        />
      </div>

      <h3 className="mt-4 mb-1 type-heading text-sm">Coordinates</h3>
      <AngleField
        label="Latitude"
        value={coordinates.latitude}
        max={90}
        sides={['N', 'S']}
        onChange={(latitude) => setCoordinates({ ...coordinates, latitude })}
      />
      <AngleField
        label="Longitude"
        value={coordinates.longitude}
        max={180}
        sides={['E', 'W']}
        onChange={(longitude) => setCoordinates({ ...coordinates, longitude })}
      />
      <p className="mt-4 text-xs text-secondary">
        Your place stays in this browser and is never part of a shared link or image. Coordinates use your browser’s
        timezone for clock times.
      </p>
    </Sheet>
  )
}

interface AngleFieldProps {
  label: string
  value: number
  max: number
  /** Letters for positive and negative. */
  sides: readonly [string, string]
  onChange: (value: number) => void
}

/** Degrees and minutes from lists, which cannot name a point off the globe. */
function AngleField({ label, value, max, sides, onChange }: AngleFieldProps) {
  // Zero has no sign, so remember which side was picked for it.
  const [side, setSide] = useState(value < 0 ? 1 : 0)
  const shownSide = value === 0 ? side : value < 0 ? 1 : 0
  const total = Math.round(Math.abs(value) * 60)
  const degrees = Math.floor(total / 60)
  const minutes = total % 60
  const change = (nextDegrees: number, nextMinutes: number, nextSide: number) => {
    setSide(nextSide)
    const size = Math.min(nextDegrees + nextMinutes / 60, max)
    onChange(nextSide === 1 && size > 0 ? -size : size)
  }
  return (
    <div role="group" aria-label={label} className="relative -ml-2 flex items-center">
      <span className="w-24 pl-2 text-sm text-secondary">{label}</span>
      <Picker label={`${label} degrees`} columns={5} value={degrees} options={degreeOptions(max)} onChange={(next) => change(next, minutes, shownSide)} />
      <Picker label={`${label} minutes`} columns={5} value={minutes} options={MINUTE_OPTIONS} onChange={(next) => change(degrees, next, shownSide)} />
      <Picker
        label={`${label} direction`}
        columns={2}
        value={shownSide}
        options={sides.map((text, i) => ({ value: i, text }))}
        onChange={(next) => change(degrees, minutes, next)}
      />
    </div>
  )
}
