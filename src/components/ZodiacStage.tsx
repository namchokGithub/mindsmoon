import * as m from 'motion/react-m'
import { useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react'
import {
  getEclipticConstellations,
  getZodiacPositions,
  normalizeDegrees,
  SIGN_DEGREES,
  toSignPosition,
  TROPICAL_SIGNS,
  type SignName,
} from '../astronomy/zodiac'
import { formatAngle } from '../format'
import type { ChosenSign } from '../modes'
import { MoonShape } from './MoonIcon'
import { SunMark } from './SunMark'

const SIGNS_OUTER = 198
const SIGNS_INNER = 164
const STARS_INNER = 138
const SUN_TRACK = 114
const MOON_TRACK = 84
/** Narrower constellations have no room for their name on the wheel. */
const NAME_DEGREES = 17

/** Longitude 0 is at the left and grows counterclockwise, as on traditional charts. */
function point(longitude: number, radius: number): [x: number, y: number] {
  const angle = (longitude * Math.PI) / 180
  return [-Math.cos(angle) * radius, Math.sin(angle) * radius]
}

function ringPath(from: number, to: number, inner: number, outer: number): string {
  const large = to - from > 180 ? 1 : 0
  const at = (longitude: number, radius: number) => point(longitude, radius).map((value) => value.toFixed(2)).join(' ')
  return `M${at(from, outer)}A${outer} ${outer} 0 ${large} 0 ${at(to, outer)}L${at(to, inner)}A${inner} ${inner} 0 ${large} 1 ${at(from, inner)}Z`
}

/** Text along the ring, turned to stay upright in the lower and upper half. */
function RingText({ longitude, radius, children }: { longitude: number; radius: number; children: string }) {
  const [x, y] = point(longitude, radius)
  const turn = 90 - normalizeDegrees(longitude)
  const upright = normalizeDegrees(longitude) < 180 ? turn : turn + 180
  return (
    <text transform={`translate(${x} ${y}) rotate(${upright})`} textAnchor="middle" dominantBaseline="central">
      {children}
    </text>
  )
}

/** Keeps counting past a full turn, so a marker that crosses 0° does not swing back the long way. */
function useUnbrokenAngle(angle: number): number {
  const shown = useRef(angle)
  shown.current += normalizeDegrees(angle - shown.current + 180) - 180
  return shown.current
}

interface ZodiacStageProps {
  moment: Date
  illumination: number
  waxing: boolean
  /** Without the signs, only the constellations and degrees of astronomy remain. */
  signs: boolean
  chosen: ChosenSign
  glideSeconds: number
  onChoose: (sign: SignName) => void
}

export default function ZodiacStage(props: ZodiacStageProps) {
  const { moment, illumination, waxing, signs, chosen, glideSeconds, onChoose } = props
  const [hovered, setHovered] = useState<SignName | null>(null)
  const { moon, sun } = getZodiacPositions(moment)
  const year = moment.getFullYear()
  const moonSign = toSignPosition(moon.longitude)
  const constellations = useMemo(() => getEclipticConstellations(year), [year])
  const named = hovered ?? chosen ?? moonSign.sign
  const start = TROPICAL_SIGNS.indexOf(named) * SIGN_DEGREES

  return (
    <div className="relative grid place-items-center pt-10 [grid-area:stage]">
      <div className="@container-size grid size-full place-items-center">
        <m.svg
          viewBox="-200 -200 400 400"
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          role="group"
          aria-label={`Zodiac wheel. The Moon is at ecliptic longitude ${formatAngle(moon.longitude)}, the Sun at ${formatAngle(sun.longitude)}.`}
          className="w-[96cqmin] rounded-full bg-background/85 select-none"
        >
          {signs &&
            TROPICAL_SIGNS.map((sign, i) => {
              const from = i * SIGN_DEGREES
              return (
                <g
                  key={sign}
                  role="button"
                  tabIndex={0}
                  aria-label={`${sign}, ${from}° to ${from + SIGN_DEGREES}°${sign === moonSign.sign ? ', the Moon is here' : ''}`}
                  aria-pressed={sign === (chosen ?? moonSign.sign)}
                  onClick={() => onChoose(sign)}
                  onKeyDown={(event: KeyboardEvent) => {
                    if (event.key !== 'Enter' && event.key !== ' ') return
                    event.preventDefault()
                    onChoose(sign)
                  }}
                  onPointerEnter={() => setHovered(sign)}
                  onPointerLeave={() => setHovered(null)}
                  className="group cursor-pointer outline-none"
                >
                  <path
                    d={ringPath(from, from + SIGN_DEGREES, SIGNS_INNER, SIGNS_OUTER)}
                    strokeWidth="1.5"
                    className={`stroke-border transition-colors group-hover:fill-elevated ${sign === moonSign.sign ? 'fill-accent/60' : 'fill-surface'}`}
                  />
                  <g
                    className={`text-xs font-medium ${sign === moonSign.sign || sign === chosen ? 'fill-highlight' : 'fill-primary'}`}
                  >
                    <RingText longitude={from + SIGN_DEGREES / 2} radius={(SIGNS_INNER + SIGNS_OUTER) / 2}>
                      {sign}
                    </RingText>
                  </g>
                  <path
                    d={ringPath(from + 0.8, from + SIGN_DEGREES - 0.8, SIGNS_INNER + 2.5, SIGNS_OUTER - 2.5)}
                    className="pointer-events-none fill-none stroke-highlight opacity-0 group-focus-visible:opacity-100"
                    strokeWidth="3"
                  />
                  {sign === chosen && (
                    <path
                      d={ringPath(from + 0.6, from + SIGN_DEGREES - 0.6, SIGNS_INNER + 2, SIGNS_OUTER - 2)}
                      className="pointer-events-none fill-none stroke-accent"
                      strokeWidth="2"
                    />
                  )}
                </g>
              )
            })}

          <g className="fill-none stroke-secondary/50" strokeWidth="1">
            <circle r={SIGNS_INNER} className="stroke-border" />
            <circle r={STARS_INNER} className="stroke-border" />
            {constellations.map(({ name, from }) => {
              const [[x1, y1], [x2, y2]] = [point(from, STARS_INNER), point(from, SIGNS_INNER)]
              return <line key={name} x1={x1} y1={y1} x2={x2} y2={y2} strokeDasharray="3 2" />
            })}
          </g>
          <g className="fill-secondary text-figure-xs italic">
            {constellations
              .filter(({ from, to }) => to - from > NAME_DEGREES)
              .map(({ name, from, to }) => (
                <RingText key={name} longitude={(from + to) / 2} radius={(STARS_INNER + SIGNS_INNER) / 2}>
                  {name}
                </RingText>
              ))}
          </g>
          <path
            aria-hidden="true"
            className="stroke-secondary/60"
            strokeWidth="1"
            d={Array.from({ length: 72 }, (_, i) => {
              const [[x1, y1], [x2, y2]] = [point(i * 5, STARS_INNER), point(i * 5, STARS_INNER - (i % 6 ? 4 : 9))]
              return `M${x1.toFixed(2)} ${y1.toFixed(2)}L${x2.toFixed(2)} ${y2.toFixed(2)}`
            }).join('')}
          />

          <Marker longitude={sun.longitude} track={SUN_TRACK} glideSeconds={glideSeconds}>
            <SunMark radius={7} />
          </Marker>
          <Marker longitude={moon.longitude} track={MOON_TRACK} glideSeconds={glideSeconds}>
            <g transform="scale(0.24)">
              <MoonShape illumination={illumination} waxing={waxing} />
            </g>
          </Marker>

          <g textAnchor="middle" className="pointer-events-none" aria-hidden="true">
            <text y="-8" className="fill-highlight font-display text-figure-lg font-medium">
              {signs ? named : moon.constellation}
            </text>
            <text y="12" className="fill-secondary text-figure">
              {signs ? `${start}° to ${start + SIGN_DEGREES}°` : 'behind the Moon'}
            </text>
            <text y="28" className="fill-secondary text-figure">
              {signs && named === moonSign.sign ? 'Moon here' : ''}
            </text>
          </g>
        </m.svg>
      </div>
    </div>
  )
}

interface MarkerProps {
  longitude: number
  track: number
  glideSeconds: number
  children: ReactNode
}

/** A body on its track with a pointer to the scale. It glides along the wheel, never across it. */
function Marker({ longitude, track, glideSeconds, children }: MarkerProps) {
  const angle = useUnbrokenAngle(longitude)
  const transition = glideSeconds ? `rotate ${glideSeconds}s linear` : 'rotate 0.5s ease-out'
  return (
    <g style={{ rotate: `${-angle}deg`, transition }} className="pointer-events-none motion-reduce:transition-none!">
      <line x1={-track - 13} x2={-STARS_INNER} className="stroke-highlight" strokeWidth="1.5" />
      <g transform={`translate(${-track} 0)`}>
        <g style={{ rotate: `${angle}deg`, transition }} className="motion-reduce:transition-none!">
          {children}
        </g>
      </g>
    </g>
  )
}
