import { memo, useId, type KeyboardEvent, type ReactNode } from 'react'
import {
  getConstellationFigures,
  getEclipticConstellations,
  SIGN_DEGREES,
  TROPICAL_SIGNS,
  type SignName,
} from '../astronomy/zodiac'
import {
  CENTRE,
  chartPath,
  FRAME,
  point,
  ringPath,
  SCALE,
  SIGNS,
  spokePath,
  STARS,
  textArc,
  textTurn,
  toChartRadius,
  wavePath,
} from './zodiac-geometry'
import { ZodiacSymbol } from './ZodiacSymbol'

/** What the pointer or the keyboard is on. */
export type WheelTarget =
  | { readonly kind: 'sign'; readonly name: SignName }
  | { readonly kind: 'constellation'; readonly name: string }
  | { readonly kind: 'moon' | 'sun' }

type OnTarget = (target: WheelTarget | null) => void

interface ArcTextProps {
  longitude: number
  radius: number
  size: number
  className?: string
  children: ReactNode
}

function ArcText({ longitude, radius, size, className, children }: ArcTextProps) {
  const id = useId()
  return (
    <>
      <path id={id} d={textArc(longitude, radius, size)} fill="none" />
      {/* Ligatures would close the gaps that the letter spacing opens. */}
      <text className={className} textAnchor="middle" style={{ fontVariantLigatures: 'none' }}>
        <textPath href={`#${id}`} startOffset="50%">
          {children}
        </textPath>
      </text>
    </>
  )
}

const translate = ([x, y]: readonly [number, number]) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`

/** An engraved edge. A braid and not a row of marks, which would read as another scale. */
const BRAID = [0, 0.5].map((phase) => wavePath((FRAME.outer + FRAME.inner) / 2, 3, 90, phase)).join('')

export const WheelFrame = memo(function WheelFrame() {
  return (
    <g className="fill-none stroke-orbit" strokeWidth="0.75">
      <circle r={FRAME.outer} className="fill-background/85 stroke-secondary/70" />
      <circle r={FRAME.inner} />
      <path d={BRAID} strokeWidth="0.6" />
    </g>
  )
})

interface SignRingProps {
  /** The sign shown in the centre. */
  active: SignName
  moonSign: SignName
  onChoose: (sign: SignName) => void
  onTarget: OnTarget
}

export const SignRing = memo(function SignRing({ active, moonSign, onChoose, onTarget }: SignRingProps) {
  return TROPICAL_SIGNS.map((sign, i) => {
    const from = i * SIGN_DEGREES
    const middle = from + SIGN_DEGREES / 2
    const show = () => onTarget({ kind: 'sign', name: sign })
    const hide = () => onTarget(null)
    return (
      <g
        key={sign}
        role="button"
        tabIndex={0}
        aria-label={`${sign}, ${from}° to ${from + SIGN_DEGREES}°${sign === moonSign ? ', the Moon is here' : ''}`}
        aria-pressed={sign === active}
        onClick={() => onChoose(sign)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          onChoose(sign)
        }}
        onPointerEnter={show}
        onPointerLeave={hide}
        onFocus={show}
        onBlur={hide}
        className={`group cursor-pointer outline-none transition-colors ${sign === active ? 'text-highlight' : 'text-primary hover:text-highlight'}`}
      >
        <path
          d={ringPath(from, from + SIGN_DEGREES, SIGNS)}
          strokeWidth="0.75"
          className="fill-transparent stroke-orbit transition-colors group-hover:fill-primary/8"
        />
        <g className="compact:hidden">
          <ZodiacSymbol sign={sign} transform={`${translate(point(middle, 193))} scale(0.78)`} />
          <ArcText longitude={middle} radius={176} size={10} className="fill-current font-display text-figure-sm font-medium tracking-engraved">
            {sign}
          </ArcText>
        </g>
        <g className="hidden compact:inline">
          <ZodiacSymbol sign={sign} transform={`${translate(point(middle, (SIGNS.outer + SIGNS.inner) / 2))} scale(1.15)`} />
        </g>
        <path
          d={ringPath(from + 0.7, from + SIGN_DEGREES - 0.7, { inner: SIGNS.inner + 2, outer: SIGNS.outer - 2 })}
          className="pointer-events-none fill-none stroke-highlight opacity-0 group-focus-visible:opacity-100"
          strokeWidth="2.5"
        />
      </g>
    )
  })
})

/** What astronomy itself marks on the ecliptic, in place of the signs. Named by month, for both hemispheres. */
const SEASONS = ['March equinox', 'June solstice', 'September equinox', 'December solstice']

export const SeasonRing = memo(function SeasonRing() {
  return (
    <g>
      <circle r={SIGNS.outer} className="fill-none stroke-orbit" strokeWidth="0.75" />
      {SEASONS.map((name, i) => (
        <g key={name}>
          <path d={spokePath(i * 90, SCALE.outer, SCALE.outer + 9)} className="stroke-secondary" strokeWidth="1" />
          <ArcText longitude={i * 90} radius={188} size={11} className="fill-primary font-display text-figure font-medium tracking-engraved compact:text-figure-md">
            {name}
          </ArcText>
        </g>
      ))}
    </g>
  )
})

const ticks = (every: number, length: number, skip: number) =>
  Array.from({ length: 360 / every }, (_, i) => i * every)
    .filter((degree) => degree % skip !== 0)
    .map((degree) => spokePath(degree, SCALE.outer, SCALE.outer - length))
    .join('')
const TICKS = { one: ticks(1, 2.5, 5), five: ticks(5, 4, 10), ten: ticks(10, 6, 361) + spokePath(0, SCALE.outer, SCALE.outer - 6) }

/** Every degree of ecliptic longitude, between the two rings that it measures. */
export const DegreeScale = memo(function DegreeScale() {
  return (
    <g aria-hidden="true">
      <g className="fill-none stroke-secondary" strokeWidth="0.6">
        <circle r={SCALE.outer} />
        <circle r={SCALE.inner} className="stroke-orbit" />
        <path d={TICKS.one} className="opacity-60 compact:hidden" />
        <path d={TICKS.five} className="opacity-80" />
        <path d={TICKS.ten} className="stroke-primary" strokeWidth="0.8" />
      </g>
      {Array.from({ length: 36 }, (_, i) => i * 10).map((degree) => (
        <text
          key={degree}
          transform={`${translate(point(degree, 155.5))} rotate(${textTurn(degree)})`}
          textAnchor="middle"
          dy="0.35em"
          className={
            degree % 30 === 0
              ? 'fill-primary text-figure-2xs font-medium compact:text-figure-sm'
              : 'fill-secondary text-figure-2xs compact:hidden'
          }
        >
          {degree}
        </text>
      ))}
    </g>
  )
})

/** The official three-letter abbreviations of the International Astronomical Union. */
const ABBREVIATIONS: Record<string, string> = {
  Aries: 'Ari',
  Taurus: 'Tau',
  Gemini: 'Gem',
  Cancer: 'Cnc',
  Leo: 'Leo',
  Virgo: 'Vir',
  Libra: 'Lib',
  Scorpius: 'Sco',
  Ophiuchus: 'Oph',
  Sagittarius: 'Sgr',
  Capricornus: 'Cap',
  Aquarius: 'Aqr',
  Pisces: 'Psc',
}
/** Narrower constellations carry their short name, and the narrowest one across the ring. */
const SHORT_DEGREES = 20
const NARROW_DEGREES = 10

/** Where the ecliptic passes from one constellation to the next. The edges hold on the ecliptic only, so they stay in the ring. */
export const ConstellationRing = memo(function ConstellationRing({ year, onTarget }: { year: number; onTarget: OnTarget }) {
  const radius = (STARS.outer + STARS.inner) / 2
  return (
    <g aria-hidden="true">
      <circle r={STARS.inner} className="fill-none stroke-orbit" strokeWidth="0.75" />
      {getEclipticConstellations(year).map(({ name, from, to }) => {
        const middle = (from + to) / 2
        const short = ABBREVIATIONS[name]
        return (
          <g
            key={name}
            onPointerEnter={() => onTarget({ kind: 'constellation', name })}
            onPointerLeave={() => onTarget(null)}
            className="fill-secondary transition-colors hover:fill-highlight"
          >
            <path d={ringPath(from, to, STARS)} className="fill-transparent" />
            <path d={spokePath(from, STARS.inner, STARS.outer)} className="stroke-secondary" strokeWidth="0.75" strokeDasharray="2.5 2" />
            {to - from < NARROW_DEGREES ? (
              <text
                transform={`${translate(point(middle, radius))} rotate(${textTurn(middle) + 90})`}
                textAnchor="middle"
                dy="0.35em"
                className="text-figure-sm"
              >
                {short}
              </text>
            ) : (
              <>
                <ArcText longitude={middle} radius={radius} size={10} className="text-figure-sm compact:hidden">
                  {to - from < SHORT_DEGREES ? short : name}
                </ArcText>
                <ArcText longitude={middle} radius={radius} size={13} className="hidden text-figure-md compact:inline">
                  {short}
                </ArcText>
              </>
            )}
          </g>
        )
      })}
    </g>
  )
})

/** The sky inside the rings, around the north pole of the ecliptic. Every dot is a real star. */
export const StarChart = memo(function StarChart({ year }: { year: number }) {
  return (
    <g aria-hidden="true" className="fill-none">
      <circle r={toChartRadius(0)} className="stroke-orbit" strokeWidth="0.75" />
      {getConstellationFigures(year).map((figure) => (
        <Figure key={figure.name} lines={figure.lines} className="text-secondary/55" />
      ))}
      <circle r={CENTRE} className="fill-background stroke-orbit" strokeWidth="0.75" />
      <circle r={CENTRE - 2.5} className="stroke-orbit/60" strokeWidth="0.5" />
    </g>
  )
})

/** Brings out the figure of one constellation. Nothing shows for those that the ecliptic does not cross. */
export const LitFigure = memo(function LitFigure({ year, name }: { year: number; name: string }) {
  const figure = getConstellationFigures(year).find((each) => each.name === name)
  return figure ? <Figure lines={figure.lines} className="text-primary" /> : null
})

function Figure({ lines, className }: { lines: ReturnType<typeof getConstellationFigures>[number]['lines']; className: string }) {
  const stars = new Map(lines.flat().map((star) => [`${star.longitude} ${star.latitude}`, star]))
  return (
    <g aria-hidden="true" className={className}>
      <path d={lines.map(chartPath).join('')} className="fill-none stroke-current" strokeWidth="0.5" strokeLinejoin="round" />
      {[...stars].map(([key, { longitude, latitude }]) => {
        const [x, y] = point(longitude, toChartRadius(latitude))
        return <circle key={key} cx={x.toFixed(2)} cy={y.toFixed(2)} r="1.1" className="fill-current" />
      })}
    </g>
  )
}
