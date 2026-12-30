import { useMemo } from 'react'
import type { CalendarDate } from '../astronomy/calendar-date'
import { getRiseSet, getSkyPosition } from '../astronomy/observer'
import { formatDate, formatInstantTime, formatTimeZone } from '../format'
import type { Place } from '../places'
import { Fact, Facts } from './Fact'

const COMPASS = ['N', 'NNE', 'NE', 'ENE', 'E', 'ESE', 'SE', 'SSE', 'S', 'SSW', 'SW', 'WSW', 'W', 'WNW', 'NW', 'NNW']

export function SkyFacts({ place, date, moment }: { place: Place; date: CalendarDate; moment: Date }) {
  const { coordinates, timeZone } = place
  // Playback by the hour stays within one day for many steps, and rise and set searches are slow.
  const { year, month, day } = date
  const riseSet = useMemo(
    () => getRiseSet({ year, month, day }, coordinates, timeZone),
    [year, month, day, coordinates, timeZone],
  )
  const { altitude, azimuth } = getSkyPosition(moment, coordinates)
  const time = (value: Date | null) => (value ? formatInstantTime(value, timeZone) : 'None this day')
  return (
    <>
      <Facts>
        {riseSet.kind === 'crosses' ? (
          <>
            <Fact term="Moonrise">{time(riseSet.rise)}</Fact>
            <Fact term="Moonset">{time(riseSet.set)}</Fact>
          </>
        ) : (
          <Fact term="Rise and set">{riseSet.kind === 'always-up' ? 'Up all day' : 'Below the horizon all day'}</Fact>
        )}
        <Fact term="Altitude">
          {altitude.toFixed(1)}°{altitude < 0 && <span className="text-secondary"> below horizon</span>}
        </Fact>
        <Fact term="Azimuth">
          {azimuth.toFixed(1)}° <span className="text-secondary">{COMPASS[Math.round(azimuth / 22.5) % 16]}</span>
        </Fact>
      </Facts>
      <p className="mt-2 text-xs text-secondary">
        Rise and set on {formatDate(date)},{' '}
        {timeZone ? `${formatTimeZone(timeZone)} time` : 'in your browser’s timezone'}. Position at the moment shown above.
      </p>
    </>
  )
}
