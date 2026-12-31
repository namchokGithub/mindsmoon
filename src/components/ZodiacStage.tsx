import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useRef, useState, type ReactNode } from 'react'
import {
  getEclipticConstellations,
  getZodiacPositions,
  normalizeDegrees,
  SIGN_DEGREES,
  toSignPosition,
  TROPICAL_SIGNS,
  type SignName,
  type ZodiacPositions,
} from '../astronomy/zodiac'
import { formatAngle } from '../format'
import type { ChosenSign } from '../modes'
import { GLIDE_STEPS } from '../playback'
import { IconButton, ICONS } from './controls'
import { InstrumentFrame, InstrumentTooltip } from './Instrument'
import { HALF, point, ringPath } from './instrument-geometry'
import { MoonShape } from './MoonIcon'
import { SCALE, SIGNS, STARS, toChartRadius } from './zodiac-geometry'
import { useGlide } from './use-glide'
import {
  ConstellationRing,
  DegreeScale,
  LitFigure,
  SeasonRing,
  SignRing,
  StarChart,
  type WheelTarget,
} from './ZodiacRings'
import { ZodiacSymbol } from './ZodiacSymbol'

/** Keeps counting past a full turn, so a part that crosses 0° does not swing back the long way. */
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

/** An instrument in layers. Only the markers, the highlight and the centre change with the moment. */
export default function ZodiacStage(props: ZodiacStageProps) {
  const { moment, illumination, waxing, signs, chosen, glideSeconds, onChoose } = props
  const [target, setTarget] = useState<WheelTarget | null>(null)
  const positions = getZodiacPositions(moment)
  const { moon, sun } = positions
  const year = moment.getFullYear()
  const moonSign = toSignPosition(moon.longitude).sign
  const active = chosen ?? moonSign

  return (
    <div className="relative flex flex-col items-center pt-10 pocket:pt-11 [grid-area:stage]">
      <div className="@container-size grid w-full flex-1 place-items-center">
        <m.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative aspect-square w-[98cqmin]"
        >
          <svg
            viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
            role="group"
            aria-label={`Zodiac wheel. The Moon is at ecliptic longitude ${formatAngle(moon.longitude)}, the Sun at ${formatAngle(sun.longitude)}.`}
            className="size-full select-none"
          >
            <InstrumentFrame />
            <StarChart year={year} />
            <AnimatePresence initial={false}>
              <m.g
                key={moon.constellation}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={{ duration: 0.4 }}
              >
                <LitFigure year={year} name={moon.constellation} />
              </m.g>
            </AnimatePresence>
            <ConstellationRing year={year} onTarget={setTarget} />
            <DegreeScale />
            {signs ? (
              <>
                <Highlight sign={active} glideSeconds={glideSeconds} />
                <SignRing active={active} moonSign={moonSign} onChoose={onChoose} onTarget={setTarget} />
              </>
            ) : (
              <SeasonRing />
            )}
            <Marker {...sun} glideSeconds={glideSeconds} className="text-solar" onHover={(on) => setTarget(on ? { kind: 'sun' } : null)}>
              <SunFace />
            </Marker>
            <Marker {...moon} glideSeconds={glideSeconds} className="text-primary" onHover={(on) => setTarget(on ? { kind: 'moon' } : null)}>
              <circle r="12.5" className="fill-background stroke-current" strokeWidth="0.75" />
              <g transform="scale(0.2)">
                <GlidingMoon illumination={illumination} waxing={waxing} glideSeconds={glideSeconds} />
              </g>
            </Marker>
            <Centre moon={moon} sign={signs ? active : null} glideSeconds={glideSeconds} />
          </svg>
          {target && (signs || target.kind !== 'sign') && (
            <Tooltip target={target} positions={positions} year={year} signs={signs} illumination={illumination} />
          )}
        </m.div>
      </div>
      <PhoneControls sign={signs ? active : null} moonSign={moonSign} constellation={moon.constellation} onChoose={onChoose} />
    </div>
  )
}

interface PhoneControlsProps {
  /** Null while the signs are off. */
  sign: SignName | null
  moonSign: SignName
  constellation: string
  onChoose: (sign: SignName) => void
}

/** On a phone the signs of the ring are small for a finger. This keeps the wheel as large as the other drawings, too. */
function PhoneControls({ sign, moonSign, constellation, onChoose }: PhoneControlsProps) {
  const turn = (by: number) => {
    const { length } = TROPICAL_SIGNS
    onChoose(TROPICAL_SIGNS[(TROPICAL_SIGNS.indexOf(sign!) + by + length) % length]!)
  }
  return (
    <div className="hidden h-16 flex-col items-center text-xs text-secondary pocket:flex">
      <p className="h-5 leading-5">{sign ? 'Sun and Moon not to scale' : `The Moon is in front of ${constellation}`}</p>
      {sign && (
        <div className="flex items-center rounded-full bg-background/85">
          <IconButton label="Previous sign" icon={ICONS.previous} onClick={() => turn(-1)} />
          <p aria-live="polite" className="w-48 text-center text-sm whitespace-nowrap font-medium text-highlight">
            {sign}
            {sign === moonSign && <span className="font-normal text-secondary">, with the Moon</span>}
          </p>
          <IconButton label="Next sign" icon={ICONS.next} onClick={() => turn(1)} />
        </div>
      )}
    </div>
  )
}

/** A pane of light over one sign. It travels around the ring to the next, at an even pace while time runs. */
function Highlight({ sign, glideSeconds }: { sign: SignName; glideSeconds: number }) {
  const angle = useUnbrokenAngle(TROPICAL_SIGNS.indexOf(sign) * SIGN_DEGREES)
  return (
    <path
      d={ringPath(0.4, SIGN_DEGREES - 0.4, { inner: SIGNS.inner + 1.5, outer: SIGNS.outer - 1 })}
      style={{
        rotate: `${-angle}deg`,
        // As fast as the Moon, which it would otherwise lose in long steps.
        transition: glideSeconds ? `rotate ${Math.min(glideSeconds * GLIDE_STEPS, 0.5)}s linear` : 'rotate 0.5s ease-out',
      }}
      className="fill-celestial/12 stroke-celestial/80 motion-reduce:transition-none!"
      strokeWidth="1"
      strokeLinejoin="round"
    />
  )
}

/** Fine rays of two lengths around an engraved disc. */
const RAYS = Array.from({ length: 24 }, (_, i) => {
  const angle = (i * Math.PI) / 12
  const [x, y] = [Math.cos(angle), Math.sin(angle)]
  const end = i % 2 ? 11 : 13.5
  return `M${(x * 9).toFixed(2)} ${(y * 9).toFixed(2)}L${(x * end).toFixed(2)} ${(y * end).toFixed(2)}`
}).join('')

function SunFace() {
  return (
    <>
      <circle r="13.5" className="fill-background/80" />
      <circle r="4.5" className="fill-current" />
      <circle r="7" className="fill-none stroke-current" strokeWidth="1" />
      <path d={RAYS} className="stroke-current" strokeWidth="0.8" strokeLinecap="round" />
    </>
  )
}

interface GlidingMoonProps {
  illumination: number
  waxing: boolean
  glideSeconds: number
}

/** The lit part changes through the phases between, as an angle that keeps growing from one new moon to the next. */
function GlidingMoon({ illumination, waxing, glideSeconds }: GlidingMoonProps) {
  const half = (Math.acos(1 - 2 * illumination) * 180) / Math.PI
  const angle = normalizeDegrees(useGlide(useUnbrokenAngle(waxing ? half : 360 - half), glideSeconds))
  return <MoonShape illumination={(1 - Math.cos((angle * Math.PI) / 180)) / 2} waxing={angle < 180} textured />
}

interface MarkerProps {
  longitude: number
  latitude: number
  glideSeconds: number
  className: string
  onHover: (on: boolean) => void
  children: ReactNode
}

/** A body at its place on the chart, with a hand to the scale. It glides along the wheel, never across it. */
function Marker({ longitude, latitude, glideSeconds, className, onHover, children }: MarkerProps) {
  const angle = useGlide(useUnbrokenAngle(longitude), glideSeconds)
  const radius = useGlide(toChartRadius(latitude), glideSeconds)
  const tip = SCALE.inner + 1
  return (
    <g transform={`rotate(${-angle})`} className={className}>
      <g className="pointer-events-none">
        <line x1={-radius - 14} x2={-tip} className="stroke-current" strokeWidth="0.9" />
        <path d={`M${-tip + 7}-2.5 ${-tip} 0 ${-tip + 7} 2.5Z`} className="fill-current" />
      </g>
      <g transform={`translate(${-radius} 0)`} onPointerEnter={() => onHover(true)} onPointerLeave={() => onHover(false)}>
        <g transform={`rotate(${angle})`}>{children}</g>
      </g>
    </g>
  )
}

/** The sign to read about, or without signs the constellation behind the Moon. */
function Centre({ moon, sign, glideSeconds }: { moon: ZodiacPositions['moon']; sign: SignName | null; glideSeconds: number }) {
  const place = toSignPosition(moon.longitude)
  const start = sign ? TROPICAL_SIGNS.indexOf(sign) * SIGN_DEGREES : 0
  const range = sign && sign !== place.sign ? `${start}° to ${start + SIGN_DEGREES}°` : null
  return (
    <g textAnchor="middle" className="pointer-events-none" aria-hidden="true">
      <AnimatePresence initial={false}>
        <m.g
          key={sign ?? `the constellation ${moon.constellation}`}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          // Over before the next step, or names would pile up on each other.
          transition={{ duration: Math.min(glideSeconds / 2 || 0.25, 0.25) }}
        >
          {sign && (
            <g className="text-celestial">
              <ZodiacSymbol sign={sign} transform="translate(0 -22) scale(1.15)" />
            </g>
          )}
          <text y={sign ? 9 : -4} className="fill-highlight font-display text-figure-lg font-medium">
            {sign ?? moon.constellation}
          </text>
        </m.g>
      </AnimatePresence>
      {!sign && (
        <text y="12" className="fill-secondary text-figure">
          behind the Moon
        </text>
      )}
      <text y={sign ? 26 : 28} className="fill-primary text-figure compact:text-figure-md tiny:hidden">
        {sign && !range && <tspan className="compact:hidden">Moon at </tspan>}
        {range ?? formatAngle(sign ? place.degrees : moon.longitude)}
      </text>
    </g>
  )
}

interface TooltipProps {
  target: WheelTarget
  positions: ZodiacPositions
  year: number
  signs: boolean
  illumination: number
}

function Tooltip({ target, positions, year, signs, illumination }: TooltipProps) {
  const describe = (): { longitude: number; radius: number; title: string; lines: string[] } => {
    if (target.kind === 'sign') {
      const start = TROPICAL_SIGNS.indexOf(target.name) * SIGN_DEGREES
      return {
        longitude: start + SIGN_DEGREES / 2,
        radius: SIGNS.inner,
        title: target.name,
        lines: ['Tropical sign', `${start}° to ${start + SIGN_DEGREES}°, an equal twelfth`],
      }
    }
    if (target.kind === 'constellation') {
      const { from, to } = getEclipticConstellations(year).find(({ name }) => name === target.name)!
      return {
        longitude: (from + to) / 2,
        radius: STARS.inner,
        title: target.name,
        lines: ['Constellation, IAU boundary', `${from.toFixed(1)}° to ${normalizeDegrees(to).toFixed(1)}°, ${(to - from).toFixed(1)}° wide`],
      }
    }
    const { longitude, latitude, constellation } = positions[target.kind]
    const { sign, degrees } = toSignPosition(longitude)
    const isMoon = target.kind === 'moon'
    return {
      longitude,
      radius: toChartRadius(latitude) - 14,
      title: isMoon ? `Moon, ${Math.round(illumination * 100)}% lit` : 'Sun',
      lines: [signs ? `${formatAngle(degrees)} in the sign ${sign}` : `Longitude ${formatAngle(longitude)}`, `In front of ${constellation}`],
    }
  }
  const { longitude, radius, title, lines } = describe()
  return <InstrumentTooltip at={point(longitude, radius)} title={title} lines={lines} />
}
