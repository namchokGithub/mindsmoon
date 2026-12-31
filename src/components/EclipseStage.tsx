import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useCallback, useEffect, useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type RefObject } from 'react'
import {
  chooseEclipse,
  getEclipsePath,
  getNorthAngle,
  getShadowView,
  isDuring,
  stageAt,
  type Contact,
  type LunarEclipse,
} from '../astronomy/eclipse'
import { getMoonOrientation } from '../astronomy/moon'
import { describeEclipse, formatInstantDate, formatInstantTime } from '../format'
import { drawDisc, loadSurface } from '../moon-disc'
import { toViewFrame } from '../viewer/view-frame'
import { IconButton, ICONS } from './controls'
import { CONTACTS } from './eclipse-contacts'
import {
  ContactPoints,
  DirectionScale,
  placeContacts,
  ShadedMoon,
  Shadows,
  Trajectory,
  type ContactPlace,
} from './EclipseChart'
import { InstrumentFrame, InstrumentTooltip } from './Instrument'
import { HALF } from './instrument-geometry'
import { useEclipseClock } from './use-eclipse-clock'

interface EclipseStageProps {
  moment: Date
  /** Seconds between playback steps of the page, or zero while paused. */
  glideSeconds: number
  onMoment: (moment: Date) => void
}

const describeContact = ({ kind, time }: Contact) => `${CONTACTS[kind].code}, ${CONTACTS[kind].name}, ${formatInstantTime(time)}`

/** The Earth's shadow at the distance of the Moon, to scale, with the Moon's calculated path across it. */
export default function EclipseStage({ moment, glideSeconds, onMoment }: EclipseStageProps) {
  const { shown, previous, next } = chooseEclipse(moment)
  const { now, playing, togglePlaying, moveTo } = useEclipseClock(shown, moment, glideSeconds, onMoment)
  const [target, setTarget] = useState<ContactPlace | null>(null)
  const time = new Date(now)
  const during = isDuring(shown, time)
  const stage = during ? stageAt(shown, time) : null
  /** The button that opens an eclipse gives way to the track, which then takes its focus. */
  const focusTrack = useRef(false)
  const seek = useCallback((contact: Date) => onMoment(contact), [onMoment])

  return (
    <div className="relative flex flex-col items-center pt-10 pocket:pt-11 [grid-area:stage]">
      <div className="@container-size grid w-full flex-1 place-items-center">
        <m.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.5 }}
          className="relative aspect-square w-[100cqmin]"
        >
          <svg
            viewBox={`${-HALF} ${-HALF} ${2 * HALF} ${2 * HALF}`}
            role="group"
            aria-label={`${describeEclipse(shown.type)} of ${formatInstantDate(shown.peak)}. ${
              during ? `${stage} stage at ${formatInstantTime(moment)}.` : 'Shown at its greatest.'
            }`}
            className="size-full select-none"
          >
            <InstrumentFrame />
            <DirectionScale />
            <AnimatePresence initial={false}>
              <m.g key={shown.peak.getTime()} {...FADE}>
                <EclipseDrawing eclipse={shown} now={during ? now : null} stage={stage} onSeek={seek} onTarget={setTarget} />
              </m.g>
            </AnimatePresence>
          </svg>
          {target && (
            <InstrumentTooltip
              at={[target.labelX, target.labelY + (target.labelY < 0 ? 10 : -10)]}
              title={`${CONTACTS[target.kind].code}, ${CONTACTS[target.kind].name}`}
              lines={[`${formatInstantDate(target.time)}, ${formatInstantTime(target.time)}`, 'Calculated. Click to go there']}
            />
          )}
        </m.div>
      </div>
      <div className="z-1 flex h-9 items-center text-sm text-primary pocket:h-5 pocket:items-end pocket:text-xs">
        {during ? (
          <p>
            <span className="font-medium text-highlight">{stage} stage</span>, {formatInstantTime(time)}
            {stage === 'Total' && <span className="text-secondary">. Red is approximate</span>}
          </p>
        ) : (
          <button
            type="button"
            onClick={() => {
              focusTrack.current = true
              onMoment(shown.peak)
            }}
            // On a phone the row is low, so the button reaches up over the edge of the drawing.
            className="relative h-9 rounded-full px-3 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight pocket:h-5 pocket:text-xs pocket:before:absolute pocket:before:inset-x-0 pocket:before:-top-6 pocket:before:bottom-0"
          >
            Go to {formatInstantDate(shown.peak)}
          </button>
        )}
      </div>
      <div className="flex w-full max-w-xl items-center rounded-full bg-background/85">
        <IconButton label="Previous eclipse" icon={ICONS.previous} disabled={!previous} onClick={() => previous && onMoment(previous)} />
        <button
          type="button"
          data-keeps-space=""
          aria-label={playing ? 'Pause the eclipse' : 'Play the eclipse'}
          onClick={togglePlaying}
          className="tooltip grid size-9 shrink-0 place-items-center rounded-full text-primary pocket:size-11 transition-colors hover:bg-elevated hover:text-highlight"
        >
          <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <path d={playing ? ICONS.pause : ICONS.play} />
          </svg>
        </button>
        <EclipseTrack eclipse={shown} now={now} takeFocus={focusTrack} onMove={moveTo} />
        <div className="text-solar *:text-current">
          <IconButton label="Greatest eclipse" icon={ICONS.greatest} onClick={() => onMoment(shown.peak)} />
        </div>
        <IconButton label="Next eclipse" icon={ICONS.next} tooltipEnd disabled={!next} onClick={() => next && onMoment(next)} />
      </div>
    </div>
  )
}

const FADE = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0, pointerEvents: 'none' },
  transition: { duration: 0.35 },
} as const

interface EclipseDrawingProps {
  eclipse: LunarEclipse
  /** Null outside the eclipse, which shows it at its greatest. */
  now: number | null
  stage: ReturnType<typeof stageAt>
  onSeek: (time: Date) => void
  onTarget: (contact: ContactPlace | null) => void
}

/** Everything that belongs to one eclipse. It keeps its own picture, so that it can fade out whole. */
function EclipseDrawing({ eclipse, now, stage, onSeek, onTarget }: EclipseDrawingProps) {
  const view = getShadowView(now === null ? eclipse.peak : new Date(now))
  const path = useMemo(() => getEclipsePath(eclipse), [eclipse])
  const contacts = useMemo(() => placeContacts(eclipse), [eclipse])
  const picture = useFullMoon(eclipse.peak)
  return (
    <>
      <Shadows eclipse={eclipse} stage={stage} />
      <Trajectory path={path} now={now} view={view} />
      <ContactPoints contacts={contacts} describe={describeContact} onSeek={onSeek} onTarget={onTarget} />
      <AnimatePresence initial={false}>
        <m.g key={now === null ? 'greatest' : 'now'} {...FADE}>
          <ShadedMoon view={view} picture={picture} faint={now === null} />
        </m.g>
      </AnimatePresence>
    </>
  )
}

/** Enough for the size of the Moon in the drawing on a sharp screen. */
const PIXELS = 256

/** The full Moon as it leans in the sky on that night, or null until the surface has loaded. Drawn once for each eclipse. */
function useFullMoon(peak: Date): string | null {
  const [picture, setPicture] = useState<string | null>(null)
  const time = peak.getTime()
  useEffect(() => {
    let current = true
    let address: string | null = null
    loadSurface().then(
      (surface) => {
        if (!current) return
        const canvas = document.createElement('canvas')
        canvas.width = canvas.height = PIXELS
        const context = canvas.getContext('2d')!
        const image = context.createImageData(PIXELS, PIXELS)
        const instant = new Date(time)
        // Lit from the front. The shadow is laid over it.
        const frame = { ...toViewFrame(getMoonOrientation(instant)), sunAzimuth: 0, sunElevation: 0 }
        drawDisc(image.data, PIXELS, surface, { ...frame, roll: (-getNorthAngle(instant) * Math.PI) / 180 })
        context.putImageData(image, 0, 0)
        canvas.toBlob((blob) => {
          if (!current || !blob) return
          address = URL.createObjectURL(blob)
          setPicture(address)
        })
      },
      // The simple drawing stays.
      () => {},
    )
    return () => {
      current = false
      if (address) URL.revokeObjectURL(address)
      setPicture(null)
    }
  }, [time])
  return picture
}

const MINUTE = 60_000

interface EclipseTrackProps {
  eclipse: LunarEclipse
  now: number
  /** Set when the track replaces the button that had the focus. */
  takeFocus: RefObject<boolean>
  onMove: (time: number) => void
}

/** Moves through one eclipse, minute by minute. The band shows how deep each stage is, the lines are the contacts. */
function EclipseTrack({ eclipse, now, takeFocus, onMove }: EclipseTrackProps) {
  const slider = useRef<HTMLDivElement>(null)
  const track = useRef<HTMLDivElement>(null)
  const [dragging, setDragging] = useState(false)
  const start = eclipse.contacts[0]!.time.getTime()
  const end = eclipse.contacts.at(-1)!.time.getTime()
  const during = now >= start && now <= end
  const position = (time: number) => ((time - start) / (end - start)) * 100
  useEffect(() => {
    if (!during || !takeFocus.current) return
    slider.current!.focus()
    takeFocus.current = false
  }, [during, takeFocus])

  const moveTo = (time: number) => {
    const next = Math.min(Math.max(time, start), end)
    if (next !== now) onMove(next)
  }
  const moveToPointer = (event: PointerEvent) => {
    const { left, width } = track.current!.getBoundingClientRect()
    moveTo(start + Math.round((((event.clientX - left) / width) * (end - start)) / MINUTE) * MINUTE)
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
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
  const instant = new Date(now)
  const stage = during ? stageAt(eclipse, instant) : null

  return (
    <div
      ref={slider}
      role="slider"
      tabIndex={0}
      aria-label="Time in the eclipse"
      aria-valuemin={0}
      aria-valuemax={Math.round((end - start) / MINUTE)}
      aria-valuenow={Math.round((Math.min(Math.max(now, start), end) - start) / MINUTE)}
      aria-valuetext={stage ? `${formatInstantTime(instant)}, ${stage.toLowerCase()}` : 'Outside the eclipse'}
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
      className="group relative h-11 min-w-0 flex-1 cursor-ew-resize touch-pan-y rounded-md px-3 select-none"
    >
      <div ref={track} className="relative h-full">
        {(['penumbral', 'partial', 'total'] as const).map((name, i) => {
          const begins = eclipse.contacts.find(({ kind }) => kind === `${name}-begins`)
          const ends = eclipse.contacts.find(({ kind }) => kind === `${name}-ends`)
          if (!begins || !ends) return null
          const [from, to] = [position(begins.time.getTime()), position(ends.time.getTime())]
          return (
            <span
              key={name}
              style={{ left: `${from}%`, width: `${to - from}%` }}
              className={`absolute top-1/2 h-1.5 -translate-y-1/2 rounded-full ${['bg-penumbra/35', 'bg-umbra/50', 'bg-umbra'][i]}`}
            />
          )
        })}
        {eclipse.contacts.map(({ kind, time }) => (
          <span
            key={kind}
            style={{ left: `${position(time.getTime())}%` }}
            className={`absolute top-1/2 w-px -translate-1/2 ${kind === 'greatest' ? 'h-5 bg-solar' : 'h-3.5 bg-secondary'}`}
          />
        ))}
        {during && (
          <span
            aria-hidden="true"
            style={{ left: `${position(now)}%` }}
            className="absolute top-2.5 h-6 w-0.5 -translate-x-1/2 rounded-full bg-accent transition-[width] group-hover:w-1"
          >
            <span
              className={`absolute bottom-full left-1/2 mb-1 -translate-x-1/2 rounded-md bg-elevated px-2 py-1 text-sm font-medium text-highlight group-focus-visible:block ${dragging ? '' : 'hidden'}`}
            >
              {formatInstantTime(instant)}
            </span>
          </span>
        )}
      </div>
    </div>
  )
}
