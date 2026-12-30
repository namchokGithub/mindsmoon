import * as m from 'motion/react-m'
import { useEffect, useId, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import { chooseEclipse, getShadowView, isDuring, stageAt, type LunarEclipse, type ShadowView } from '../astronomy/eclipse'
import { describeEclipse, formatInstantDate, formatInstantTime } from '../format'
import { IconButton, ICONS, TextButton } from './controls'
import { MoonShape } from './MoonIcon'

/** Units of the drawing for each degree of sky. */
const SCALE = 100
const HALF_WIDTH = 190

const toPlace = ({ east, north }: ShadowView) => ({ x: -east * SCALE, y: -north * SCALE })

interface EclipseStageProps {
  moment: Date
  onMoment: (moment: Date) => void
}

/** The Earth's shadow at the distance of the Moon, to scale, with the Moon's calculated path across it. */
export default function EclipseStage({ moment, onMoment }: EclipseStageProps) {
  const id = useId()
  const { shown, previous, next } = chooseEclipse(moment)
  const during = isDuring(shown, moment)
  const stage = stageAt(shown, moment)
  const peak = getShadowView(shown.peak)
  const now = during ? getShadowView(moment) : peak
  const moon = toPlace(now)
  const moonRadius = now.moonRadius * SCALE
  const umbra = now.umbraRadius * SCALE
  const penumbra = now.penumbraRadius * SCALE
  const contacts = shown.contacts.map((contact) => ({ ...contact, ...toPlace(getShadowView(contact.time)) }))
  /** The button that opens an eclipse gives way to the track, which then takes its focus. */
  const focusTrack = useRef(false)
  const first = contacts[0]!
  const last = contacts.at(-1)!

  return (
    <div className="relative flex flex-col items-center pt-10 [grid-area:stage]">
      <div className="@container-size grid w-full flex-1 place-items-center">
        <m.svg
          viewBox={`${-HALF_WIDTH} ${-HALF_WIDTH} ${2 * HALF_WIDTH} ${2 * HALF_WIDTH}`}
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          role="img"
          aria-label={`${describeEclipse(shown.type)} of ${formatInstantDate(shown.peak)}. ${
            during ? `${stage} stage at ${formatInstantTime(moment)}.` : 'Shown at its greatest.'
          }`}
          className="w-[100cqmin] rounded-full bg-background/85"
        >
          <defs>
            <clipPath id={`${id}-moon`}>
              <circle cx={moon.x} cy={moon.y} r={moonRadius} />
            </clipPath>
            {/* Sunlight fades from the outer edge of the penumbra to nothing at the umbra. */}
            <radialGradient id={`${id}-penumbra`} gradientUnits="userSpaceOnUse" cx="0" cy="0" r={penumbra}>
              <stop offset={umbra / penumbra} stopColor="black" stopOpacity="0.75" />
              <stop offset="1" stopColor="black" stopOpacity="0" />
            </radialGradient>
          </defs>

          <circle r={penumbra} className="fill-surface stroke-secondary" strokeWidth="1" strokeDasharray="4 3" />
          <circle r={umbra} className="fill-elevated stroke-primary" strokeWidth="1.25" />
          <path d="M-4 0h8M0-4v8" className="stroke-secondary" strokeWidth="1" />
          <g className="fill-primary text-[11px]" textAnchor="middle">
            <text y={(peak.north > 0 ? 1 : -1) * (umbra - 16) + 4}>Umbra</text>
            <text y={(peak.north > 0 ? 1 : -1) * (penumbra - 16) + 4}>Penumbra</text>
          </g>

          <line x1={first.x} y1={first.y} x2={last.x} y2={last.y} className="stroke-secondary" strokeWidth="1" />
          {contacts.map(({ kind, x, y }) => (
            <circle key={kind} cx={x} cy={y} r={moonRadius} className="fill-none stroke-secondary/60" strokeWidth="1" />
          ))}

          <g opacity={during ? 1 : 0.55}>
            <g transform={`translate(${moon.x} ${moon.y}) scale(${moonRadius / 50})`}>
              <MoonShape illumination={1} waxing textured />
            </g>
            <g clipPath={`url(#${id}-moon)`}>
              <circle r={penumbra} fill={`url(#${id}-penumbra)`} />
              <circle r={umbra} fill="black" fillOpacity="0.3" />
            </g>
            <circle
              cx={moon.x}
              cy={moon.y}
              r={moonRadius}
              className={`fill-none ${during ? 'stroke-accent' : 'stroke-primary'}`}
              strokeWidth="1.5"
            />
          </g>

          <g className="fill-secondary text-[10px]" textAnchor="middle" aria-hidden="true">
            <text y={-HALF_WIDTH + 12}>N</text>
            <text x={-HALF_WIDTH + 8} y="4">E</text>
            <text x={HALF_WIDTH - 8} y="4">W</text>
          </g>
        </m.svg>
      </div>
      <div className="flex w-full max-w-lg items-center gap-1 rounded-full bg-background/85">
        <IconButton label="Previous eclipse" icon={ICONS.previous} disabled={!previous} onClick={() => previous && onMoment(previous)} />
        {during ? (
          <EclipseTrack eclipse={shown} moment={moment} takeFocus={focusTrack} onMoment={onMoment} />
        ) : (
          <div className="flex min-w-0 flex-1 justify-center">
            <TextButton 
              onClick={() => {
                focusTrack.current = true
                onMoment(shown.peak)
              }}
            >
              Go to {formatInstantDate(shown.peak)}</TextButton>
          </div>
        )}
        <IconButton label="Next eclipse" icon={ICONS.next} disabled={!next} onClick={() => next && onMoment(next)} />
      </div>
    </div>
  )
}

const MINUTE = 60_000

interface EclipseTrackProps {
  eclipse: LunarEclipse
  moment: Date
  /** Set when the track replaces the button that had the focus. */
  takeFocus: RefObject<boolean>
  onMoment: (moment: Date) => void
}

/** Moves through one eclipse, minute by minute. The band shows how deep each stage is. */
function EclipseTrack({ eclipse, moment, takeFocus, onMoment }: EclipseTrackProps) {
  const slider = useRef<HTMLDivElement>(null)
  useEffect(() => {
    if (takeFocus.current) slider.current!.focus()
    takeFocus.current = false
  }, [takeFocus])
  const track = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const start = eclipse.contacts[0]!.time.getTime()
  const end = eclipse.contacts.at(-1)!.time.getTime()
  const position = (time: Date) => ((time.getTime() - start) / (end - start)) * 100

  const moveTo = (time: number) => {
    const next = Math.min(Math.max(time, start), end)
    if (next !== moment.getTime()) onMoment(new Date(next))
  }
  const moveToPointer = (event: PointerEvent) => {
    const { left, width } = track.current!.getBoundingClientRect()
    moveTo(start + Math.round((((event.clientX - left) / width) * (end - start)) / MINUTE) * MINUTE)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const now = moment.getTime()
    const targets: Record<string, number> = {
      ArrowLeft: now - MINUTE,
      ArrowDown: now - MINUTE,
      ArrowRight: now + MINUTE,
      ArrowUp: now + MINUTE,
      PageDown: now - 15 * MINUTE,
      PageUp: now + 15 * MINUTE,
      Home: start,
      End: end,
    }
    const target = targets[event.key]
    if (target === undefined) return
    event.preventDefault()
    moveTo(target)
  }
  const stage = stageAt(eclipse, moment)

  return (
    <div
      ref={slider}
      role="slider"
      tabIndex={0}
      aria-label="Time in the eclipse"
      aria-valuemin={0}
      aria-valuemax={Math.round((end - start) / MINUTE)}
      aria-valuenow={Math.round((moment.getTime() - start) / MINUTE)}
      aria-valuetext={`${formatInstantTime(moment)}, ${stage?.toLowerCase()}`}
      onKeyDown={onKeyDown}
      onPointerDown={(event) => {
        if (event.button !== 0) return
        event.currentTarget.setPointerCapture(event.pointerId)
        setDragging(true)
        moveToPointer(event)
      }}
      onPointerMove={(event) => {
        if (event.currentTarget.hasPointerCapture(event.pointerId)) moveToPointer(event)
      }}
      onLostPointerCapture={() => setDragging(false)}
      className="group relative h-11 min-w-0 flex-1 cursor-ew-resize touch-pan-y rounded-md px-2 select-none"
    >
      <div ref={track} className="relative h-full">
        {(['penumbral', 'partial', 'total'] as const).map((name, i) => {
          const begins = eclipse.contacts.find(({ kind }) => kind === `${name}-begins`)
          const ends = eclipse.contacts.find(({ kind }) => kind === `${name}-ends`)
          if (!begins || !ends) return null
          return (
            <span
              key={name}
              style={{ left: `${position(begins.time)}%`, width: `${position(ends.time) - position(begins.time)}%` }}
              className={`absolute top-5 h-1.5 rounded-full ${['bg-border', 'bg-secondary', 'bg-highlight'][i]}`}
            />
          )
        })}
        <span
          aria-hidden="true"
          style={{ left: `${position(moment)}%` }}
          className="absolute top-2.5 h-6 w-0.5 -translate-x-1/2 rounded-full bg-accent transition-[width] group-hover:w-1"
        >
          <span
            className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-elevated px-2 py-1 text-sm font-medium text-highlight tabular-nums group-focus-visible:block ${dragging ? '' : 'hidden'}`}
          >
            {formatInstantTime(moment)}
          </span>
        </span>
      </div>
    </div>
  )
}
