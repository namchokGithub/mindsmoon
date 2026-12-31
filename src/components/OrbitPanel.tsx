import { useMemo } from 'react'
import { getYearEvents, type EclipseType } from '../astronomy/events'
import type { DayPhase, MoonState } from '../astronomy/moon'
import { getOrbitGeometry } from '../astronomy/orbit'
import { describeEclipse, formatAngle, formatDistance, formatIllumination, formatInstantDate } from '../format'
import { ORBIT_LAYERS, type OrbitLayer } from '../modes'
import { TextButton } from './controls'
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
  layers: readonly OrbitLayer[]
  onLayersChange: (layers: readonly OrbitLayer[]) => void
}

export default function OrbitPanel({ moment, phase, state, layers, onLayersChange }: OrbitPanelProps) {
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
        {/* As tall as the longest of its texts, so that nothing below it moves. */}
        <p className="min-h-20 text-sm text-primary">{explainPhase(orbit.elongation)}</p>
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
          <Fact term="Sun to node">{orbit.sunToNode.toFixed(0)}°</Fact>
        </Facts>
      </div>
      <div role="group" aria-label="Show in the drawing" className="mt-3 -ml-1 flex flex-wrap gap-1">
        {ORBIT_LAYERS.map(({ value, text }) => {
          const on = layers.includes(value)
          return (
            <TextButton
              key={value}
              pressed={on}
              onClick={() => onLayersChange(on ? layers.filter((other) => other !== value) : [...layers, value])}
            >
              {text}
            </TextButton>
          )
        })}
      </div>
      <h3 className="mt-4 type-heading">Why not an eclipse every month?</h3>
      <p className="mt-1 text-sm text-primary">
        The Moon’s path is tilted, so it usually passes above or below the Earth’s shadow. It crosses the plane of the
        Earth’s orbit, the ecliptic, at two nodes: northward at the ascending node, southward at the descending one. An
        eclipse needs a new or full moon near a node.
      </p>
      <p className="mt-2 text-sm text-primary">
        At the full moon of {formatInstantDate(nextFullMoon)} the Moon is {Math.abs(latitudeAtFull).toFixed(1)}°{' '}
        {side(latitudeAtFull)} of the ecliptic.{' '}
        {eclipse ? `That is close enough for a ${describeEclipse(eclipse).toLowerCase()}.` : 'It misses the shadow, so there is no eclipse.'}
      </p>
      <p className="mt-3 text-xs text-secondary">
        The Earth and the Moon are drawn 10 times too large. The path, its tilt, the nodes, all distances and the width
        of the shadow are calculated and to scale. The path is bright north of the ecliptic and dim south of it. Its
        ends do not meet, because the orbit shifts within a month.
      </p>
      <p className="mt-2 text-xs text-secondary">
        The grid has a ring each 100,000 km and counts angles from the Sun, which is off to the right, about{' '}
        {Math.round(149_597_871 / state.distanceKm / 10) * 10} times farther than the Moon. The clouds and the glow of the
        air are only illustrations, and so are the colours of the shadow.
      </p>
    </>
  )
}
