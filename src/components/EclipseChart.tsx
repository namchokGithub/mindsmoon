import { memo, useId, type KeyboardEvent } from 'react'
import {
  getShadowView,
  shadowMagnitude,
  sunlightShare,
  type Contact,
  type EclipseStage,
  type LunarEclipse,
  type PathPoint,
  type ShadowView,
} from '../astronomy/eclipse'
import { CONTACTS } from './eclipse-contacts'
import { ArcText } from './Instrument'
import { FRAME, point, textTurn, ticksPath, translate } from './instrument-geometry'
import { MoonShape } from './MoonIcon'

/** Units of the drawing for each degree of sky. */
const SCALE = 100

/** East is at the left, as in the sky with north up. */
export const toPlace = ({ east, north }: { east: number; north: number }) => ({ x: -east * SCALE, y: -north * SCALE })

/** Position angles count from north through east. The angles of the drawing start at the left. */
const toAngle = (positionAngle: number) => positionAngle - 90

const TICKS = {
  one: ticksPath(1, FRAME.inner, FRAME.inner - 2.5, 5),
  five: ticksPath(5, FRAME.inner, FRAME.inner - 4, 10),
  ten: ticksPath(10, FRAME.inner, FRAME.inner - 6),
}
const CARDINALS: Record<number, string> = { 0: 'N', 90: 'E', 180: 'S', 270: 'W' }

/** Position angles around the sky, and the cross of north and east through the centre of the shadow. */
export const DirectionScale = memo(function DirectionScale() {
  return (
    <g aria-hidden="true">
      <g className="fill-none stroke-secondary" strokeWidth="0.6">
        <path d={TICKS.one} className="opacity-60 compact:hidden" />
        <path d={TICKS.five} className="opacity-80" />
        <path d={TICKS.ten} className="stroke-primary" strokeWidth="0.8" />
        <path d="M-186 0H186M0-186V186" className="stroke-orbit/70" />
      </g>
      {Array.from({ length: 12 }, (_, i) => i * 30).map((degree) => {
        const cardinal = CARDINALS[degree]
        const angle = toAngle(degree)
        return (
          <text
            key={degree}
            transform={`${translate(point(angle, 194.5))} rotate(${cardinal ? 0 : textTurn(angle)})`}
            textAnchor="middle"
            dy="0.35em"
            className={
              cardinal
                ? 'fill-highlight font-display text-figure font-medium compact:text-figure-md tiny:text-figure-lg'
                : 'fill-secondary text-figure-2xs compact:hidden'
            }
          >
            {cardinal ?? degree}
          </text>
        )
      })}
      {/* In the corner outside the frame, where no path can reach it. */}
      <g transform="translate(190 204)" className="compact:hidden">
        <path d="M-25-3V0H25V-3" className="fill-none stroke-secondary" strokeWidth="0.75" />
        <text y="10" textAnchor="middle" className="fill-secondary text-figure-2xs">
          0.5° of sky
        </text>
      </g>
    </g>
  )
})

/** The two shadows, by their calculated sizes at the greatest eclipse. */
export const Shadows = memo(function Shadows({ eclipse, stage }: { eclipse: LunarEclipse; stage: EclipseStage | null }) {
  const id = useId()
  const peak = getShadowView(eclipse.peak)
  const [umbra, penumbra] = [peak.umbraRadius * SCALE, peak.penumbraRadius * SCALE]
  // The names keep to the side that the Moon does not cross.
  const { x, y } = toPlace(peak)
  const nameAngle = Math.abs(x) + Math.abs(y) < 1 ? 90 : y < 0 ? 90 : 270
  return (
    <g aria-hidden="true">
      <defs>
        <radialGradient id={`${id}-penumbra`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={penumbra}>
          <stop offset={umbra / penumbra} className="[stop-color:var(--moon-penumbra)]" stopOpacity="0.2" />
          <stop offset="1" className="[stop-color:var(--moon-penumbra)]" stopOpacity="0.03" />
        </radialGradient>
        <radialGradient id={`${id}-umbra`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={umbra}>
          <stop offset="0" className="[stop-color:var(--moon-umbra)]" stopOpacity="0.1" />
          <stop offset="1" className="[stop-color:var(--moon-umbra)]" stopOpacity="0.24" />
        </radialGradient>
      </defs>
      <circle
        r={penumbra}
        fill={`url(#${id}-penumbra)`}
        strokeWidth={stage === 'Penumbral' ? 1.25 : 0.75}
        className={`transition-[stroke] duration-500 ${stage === 'Penumbral' ? 'stroke-penumbra' : 'stroke-penumbra/50'}`}
      />
      <circle r={umbra} className="fill-background" />
      <circle
        r={umbra}
        fill={`url(#${id}-umbra)`}
        strokeWidth={stage === 'Partial' || stage === 'Total' ? 1.25 : 0.75}
        className={`transition-[stroke] duration-500 ${stage === 'Partial' || stage === 'Total' ? 'stroke-umbra' : 'stroke-umbra/60'}`}
      />
      <ArcText longitude={nameAngle} radius={umbra - 10} size={10} className="fill-umbra text-figure-sm tracking-engraved compact:text-figure-md tiny:text-figure-lg">
        Umbra
      </ArcText>
      <ArcText longitude={nameAngle} radius={penumbra - 10} size={10} className="fill-penumbra text-figure-sm tracking-engraved compact:text-figure-md tiny:text-figure-lg">
        Penumbra
      </ArcText>
    </g>
  )
})

const toPath = (points: readonly { east: number; north: number }[]) =>
  `M${points.map(toPlace).map(({ x, y }) => `${x.toFixed(2)} ${y.toFixed(2)}`).join('L')}`

/** The calculated path, with the part already covered brighter. */
export function Trajectory({ path, now, view }: { path: readonly PathPoint[]; now: number | null; view: ShadowView }) {
  const covered = now === null ? [] : [...path.filter(({ time }) => time < now), view]
  return (
    <g aria-hidden="true" className="fill-none" strokeLinecap="round">
      <WholePath path={path} />
      {covered.length > 1 && <path d={toPath(covered)} className="stroke-highlight" strokeWidth="1.25" />}
    </g>
  )
}

const WholePath = memo(function WholePath({ path }: { path: readonly PathPoint[] }) {
  const [before, last] = [toPlace(path.at(-2)!), toPlace(path.at(-1)!)]
  const heading = (Math.atan2(last.y - before.y, last.x - before.x) * 180) / Math.PI
  return (
    <>
      <path d={toPath(path)} className="stroke-secondary" strokeWidth="0.75" />
      {/* Which way the Moon goes. */}
      <path d="M9-3.5 14 0 9 3.5" transform={`translate(${last.x} ${last.y}) rotate(${heading})`} className="stroke-secondary" strokeWidth="0.75" />
    </>
  )
})

const LABEL_AWAY = 40
/** Labels closer than this along the path would run into each other. */
const LABEL_GAP = 24
/** Beyond this, a label outside the path would reach the scale, so all of them go inside. */
const FAR_PATH = 110
/** The farthest that a label may be from the centre, clear of the numbers on the scale. */
const LABEL_LIMIT = 178

export interface ContactPlace extends Contact {
  readonly x: number
  readonly y: number
  readonly moonRadius: number
  readonly labelX: number
  readonly labelY: number
}

/** Where to mark each contact, on the calculated place of the Moon, and where its label has room. */
export function placeContacts(eclipse: LunarEclipse): readonly ContactPlace[] {
  const places = eclipse.contacts.map((contact) => {
    const view = getShadowView(contact.time)
    return { ...contact, ...toPlace(view), moonRadius: view.moonRadius * SCALE }
  })
  const [first, last] = [places[0]!, places.at(-1)!]
  const length = Math.hypot(last.x - first.x, last.y - first.y)
  const [alongX, alongY] = [(last.x - first.x) / length, (last.y - first.y) / length]
  const peak = places.find(({ kind }) => kind === 'greatest')!
  // Across the path, away from the centre of the shadow.
  const side = peak.x * -alongY + peak.y * alongX >= 0 ? 1 : -1
  const distance = Math.abs(peak.x * -alongY + peak.y * alongX)
  const far = distance > FAR_PATH
  const outward = far ? -side : side
  const along = ({ x, y }: { x: number; y: number }) => (x - peak.x) * alongX + (y - peak.y) * alongY

  // Contacts are symmetrical in time about the greatest, so each half spreads outward from it.
  const spread = (half: typeof places) => {
    // The label of the greatest eclipse is across the path from the others, unless the path is far.
    let edge = far ? 0 : LABEL_GAP / -2
    return half.map((place) => {
      edge = Math.max(Math.abs(along(place)), edge + LABEL_GAP)
      return edge
    })
  }
  const middle = places.indexOf(peak)
  const before = spread(places.slice(0, middle).reverse()).reverse()
  const after = spread(places.slice(middle + 1))
  const labels = [...before.map((edge) => -edge), 0, ...after]
  return places.map((place, i) => {
    const away = place.kind === 'greatest' && !far ? -outward : outward
    const labelX = peak.x + labels[i]! * alongX - alongY * LABEL_AWAY * away
    const labelY = peak.y + labels[i]! * alongY + alongX * LABEL_AWAY * away
    const pull = Math.min(LABEL_LIMIT / Math.hypot(labelX, labelY), 1)
    return { ...place, labelX: labelX * pull, labelY: labelY * pull }
  })
}

const isUmbral = (kind: Contact['kind']) => kind.startsWith('partial') || kind.startsWith('total')
const colorOf = (kind: Contact['kind']) => (kind === 'greatest' ? 'text-solar' : isUmbral(kind) ? 'text-umbra' : 'text-penumbra')

/** The mark of a contact, around the origin: a diamond for the greatest eclipse, a ring for the others. */
export function ContactMark({ kind }: { kind: Contact['kind'] }) {
  return kind === 'greatest' ? (
    <path d="M0-4.5 4.5 0 0 4.5-4.5 0Z" className="fill-current" />
  ) : (
    <circle r="2.75" className="fill-background stroke-current" strokeWidth="1.25" />
  )
}

interface ContactPointsProps {
  contacts: readonly ContactPlace[]
  describe: (contact: Contact) => string
  onSeek: (time: Date) => void
  onTarget: (contact: ContactPlace | null) => void
}

export const ContactPoints = memo(function ContactPoints({ contacts, describe, onSeek, onTarget }: ContactPointsProps) {
  return contacts.map((contact) => {
    const { kind, time, x, y, moonRadius, labelX, labelY } = contact
    const reach = Math.hypot(labelX - x, labelY - y)
    const end = { x: labelX + ((x - labelX) / reach) * 9, y: labelY + ((y - labelY) / reach) * 9 }
    return (
      <g
        key={kind}
        role="button"
        tabIndex={0}
        aria-label={describe(contact)}
        onClick={() => onSeek(time)}
        onKeyDown={(event: KeyboardEvent) => {
          if (event.key !== 'Enter' && event.key !== ' ') return
          event.preventDefault()
          onSeek(time)
        }}
        onPointerEnter={() => onTarget(contact)}
        onPointerLeave={() => onTarget(null)}
        onFocus={() => onTarget(contact)}
        onBlur={() => onTarget(null)}
        className={`group cursor-pointer outline-none ${colorOf(kind)}`}
      >
        {/* The Moon as it stands at this contact. */}
        <circle
          cx={x}
          cy={y}
          r={moonRadius}
          strokeWidth="0.75"
          className={`pointer-events-none fill-none stroke-current transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100 ${kind === 'greatest' ? 'opacity-60' : 'opacity-20'}`}
        />
        <line x1={x} y1={y} x2={end.x} y2={end.y} className="stroke-current opacity-50" strokeWidth="0.6" />
        <circle cx={labelX} cy={labelY} r="12" className="fill-transparent stroke-highlight stroke-0 group-focus-visible:stroke-2" />
        <circle cx={x} cy={y} r="8" className="fill-transparent" />
        <g transform={`translate(${x} ${y})`}>
          <ContactMark kind={kind} />
        </g>
        <text
          x={labelX}
          y={labelY}
          dy="0.35em"
          textAnchor="middle"
          className="fill-current font-display text-figure font-medium group-hover:fill-highlight compact:text-figure-md tiny:text-figure-lg"
        >
          {CONTACTS[kind].code}
        </text>
      </g>
    )
  })
})

const PENUMBRA_STOPS = Array.from({ length: 9 }, (_, i) => i / 8)

/**
 * Copper light in the umbra, brighter toward its edge. An illustration: the real colour depends on the
 * air around the Earth and cannot be calculated. While part of the Moon is in sunlight, that light
 * drowns the glow, so it comes up only as the Moon goes under.
 */
function umbraColors(view: ShadowView): [centre: string, edge: string] {
  const depth = Math.min(Math.max((shadowMagnitude(view, view.umbraRadius) - 0.7) / 0.4, 0), 1)
  const glow = depth * depth * (3 - 2 * depth)
  const mix = (dark: number[], bright: number[]) =>
    `rgb(${dark.map((value, i) => Math.round(value + (bright[i]! - value) * glow)).join(' ')})`
  return [mix([26, 19, 21], [122, 52, 40]), mix([46, 34, 36], [214, 122, 92])]
}

interface ShadedMoonProps {
  view: ShadowView
  /** A picture of the full Moon, or null until it is drawn. */
  picture: string | null
  faint: boolean
}

/** The Moon with the shadow on it. The edges are calculated, the light in the umbra is not. */
export function ShadedMoon({ view, picture, faint }: ShadedMoonProps) {
  const id = useId()
  const { x, y } = toPlace(view)
  const [radius, umbra, penumbra] = [view.moonRadius * SCALE, view.umbraRadius * SCALE, view.penumbraRadius * SCALE]
  const [centre, edge] = umbraColors(view)
  return (
    <g aria-hidden="true" className="pointer-events-none">
      <defs>
        <clipPath id={`${id}-moon`}>
          <circle cx={x} cy={y} r={radius} />
        </clipPath>
        <radialGradient id={`${id}-penumbra`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={penumbra}>
          {PENUMBRA_STOPS.map((share) => (
            <stop
              key={share}
              offset={(umbra + share * (penumbra - umbra)) / penumbra}
              stopColor="black"
              // The eye sees about the cube root of light.
              stopOpacity={Math.min(1 - Math.cbrt(sunlightShare(1 - share)), 0.86)}
            />
          ))}
        </radialGradient>
        <radialGradient id={`${id}-umbra`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={umbra}>
          <stop offset="0" stopColor={centre} />
          <stop offset="0.6" stopColor={centre} />
          <stop offset="1" stopColor={edge} />
        </radialGradient>
        {/* Keeps the half shadow out of the full one, which has its own light. */}
        <mask id={`${id}-outside`} maskUnits="userSpaceOnUse" x={x - radius} y={y - radius} width={2 * radius} height={2 * radius}>
          <rect x={x - radius} y={y - radius} width={2 * radius} height={2 * radius} fill="white" />
          <circle r={umbra} fill="black" />
        </mask>
      </defs>
      <circle cx={x} cy={y} r={radius} className="fill-background" />
      <g clipPath={`url(#${id}-moon)`} opacity={faint ? 0.55 : 1} style={{ isolation: 'isolate' }}>
        {picture ? (
          <image href={picture} x={x - radius} y={y - radius} width={2 * radius} height={2 * radius} />
        ) : (
          <g transform={`translate(${x} ${y}) scale(${radius / 50})`}>
            <MoonShape illumination={1} waxing textured />
          </g>
        )}
        <g mask={`url(#${id}-outside)`}>
          <circle r={penumbra} fill={`url(#${id}-penumbra)`} />
        </g>
        <circle r={umbra} fill={`url(#${id}-umbra)`} style={{ mixBlendMode: 'multiply' }} />
      </g>
      <circle cx={x} cy={y} r={radius} className="fill-none stroke-primary/60" strokeWidth="0.6" />
    </g>
  )
}

