import { useMemo } from 'react'
import { getYearEvents, type EclipseType } from '../astronomy/events'
import type { DayPhase, MoonState } from '../astronomy/moon'
import { getOrbitGeometry } from '../astronomy/orbit'
import { describeEclipse, formatAngle, formatDistance, formatIllumination, formatInstantDate } from '../format'
import { Fact, Facts } from './Fact'
import { MoonIcon } from './MoonIcon'

/** What the angle at the Earth between the Sun and the Moon does to the lit side. */
function explainPhase(elongation: number): string {
  if (elongation < 10 || elongation > 350) return 'The Moon is between the Earth and the Sun. Its lit side faces away from us.'
  if (elongation > 170 && elongation < 190) return 'The Earth is between the Sun and the Moon. We look straight at the lit side.'
  if (Math.abs((elongation % 180) - 90) < 10) return 'The Moon is at a right angle to the Sun. We see half of the lit side.'
  const toward = elongation < 90 || elongation > 270
  return toward
    ? 'The Moon is on the sunward side of the Earth. Most of its lit side faces away from us.'
    : 'The Moon is on the far side of the Earth from the Sun. Most of its lit side faces us.'
}

function eclipseAt(fullMoon: Date): EclipseType | null {
  // A full moon and the peak of its eclipse are minutes apart.
  const event = getYearEvents(fullMoon.getFullYear()).all.find(
    ({ kind, time }) => kind === 'lunar-eclipse' && Math.abs(time.getTime() - fullMoon.getTime()) < 86_400_000,
  )
  return event?.kind === 'lunar-eclipse' ? event.eclipse : null
}

interface OrbitPanelProps {
  moment: Date
  phase: DayPhase
  state: MoonState
}

export default function OrbitPanel({ moment, phase, state }: OrbitPanelProps) {
  const time = moment.getTime()
  const orbit = useMemo(() => getOrbitGeometry(new Date(time)), [time])
  const { nextFullMoon } = state
  const latitudeAtFull = useMemo(() => getOrbitGeometry(nextFullMoon).moonLatitude, [nextFullMoon.getTime()])
  const eclipse = eclipseAt(nextFullMoon)
  const side = (latitude: number) => (latitude >= 0 ? 'north' : 'south')
  return (
    <>
      <div className="flex items-center gap-4">
        <MoonIcon illumination={phase.illumination} waxing={phase.waxing} textured className="size-16 shrink-0" />
        <p className="text-sm text-primary">{explainPhase(orbit.elongation)}</p>
      </div>
      <div className="mt-3">
        <Facts>
          <Fact term="Illumination">{formatIllumination(state.illumination)}</Fact>
          <Fact term="Angle from Sun">{formatAngle(orbit.elongation)}</Fact>
          <Fact term="Distance">{formatDistance(state.distanceKm)}</Fact>
          <Fact term="Orbit tilt">{orbit.inclination.toFixed(1)}°</Fact>
          <Fact term="Moon’s height">
            {Math.abs(orbit.moonLatitude).toFixed(1)}° {side(orbit.moonLatitude)}
          </Fact>
          <Fact term="Sun to crossing">{orbit.sunToNode.toFixed(0)}°</Fact>
        </Facts>
      </div>
      <h3 className="mt-4 font-medium">Why not an eclipse every month?</h3>
      <p className="mt-1 text-sm text-primary">
        The Moon’s path is tilted, so it usually passes above or below the Earth’s shadow. An eclipse needs a new or full
        moon near a crossing point, when the Sun lines up with it.
      </p>
      <p className="mt-2 text-sm text-primary">
        At the full moon of {formatInstantDate(nextFullMoon)} the Moon is {Math.abs(latitudeAtFull).toFixed(1)}°{' '}
        {side(latitudeAtFull)} of the Earth’s orbital plane.{' '}
        {eclipse ? `That is close enough for a ${describeEclipse(eclipse).toLowerCase()}.` : 'It misses the shadow, so there is no eclipse.'}
      </p>
      <p className="mt-3 text-xs text-secondary">
        Not to scale. The Earth and the Moon are drawn 10 times too large for the distance between them, and the Sun is
        off to the right, about {Math.round(149_597_871 / state.distanceKm / 10) * 10} times farther than the Moon.
        Angles, the shape of the path and its tilt are calculated.
      </p>
    </>
  )
}
