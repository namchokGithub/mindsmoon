import * as m from 'motion/react-m'
import { lazy, Suspense, useEffect, useMemo, useRef, useState, type KeyboardEvent } from 'react'
import type { DayPhase, MoonOrientation } from '../astronomy/moon'
import { ErrorBoundary } from '../error-boundary'
import { describeDay } from '../format'
import { useReducedMotion } from '../use-reduced-motion'
import type { Stage, ViewerActions } from '../viewer/CameraRig'
import { toViewFrame } from '../viewer/view-frame'
import { IconButton, ICONS, Tabs } from './controls'
import { MoonIcon } from './MoonIcon'

const MoonViewer = lazy(() => import('../viewer/MoonViewer'))

const ZOOM_STEP = 0.75
const ROTATE_STEP = Math.PI / 12

const KEY_ACTIONS: Record<string, (viewer: ViewerActions) => void> = {
  ArrowLeft: (viewer) => viewer.rotate(-ROTATE_STEP, 0),
  ArrowRight: (viewer) => viewer.rotate(ROTATE_STEP, 0),
  ArrowUp: (viewer) => viewer.rotate(0, -ROTATE_STEP),
  ArrowDown: (viewer) => viewer.rotate(0, ROTATE_STEP),
  '+': (viewer) => viewer.zoom(ZOOM_STEP),
  '=': (viewer) => viewer.zoom(ZOOM_STEP),
  '-': (viewer) => viewer.zoom(1 / ZOOM_STEP),
  Home: (viewer) => viewer.resetCamera(),
}

/** Tracks where the disc sits inside the canvas layer. */
function useStage(layer: HTMLElement | null, disc: HTMLElement | null): Stage | null {
  const [stage, setStage] = useState<Stage | null>(null)
  useEffect(() => {
    if (!layer || !disc) return
    const measure = () => {
      const outer = layer.getBoundingClientRect()
      const inner = disc.getBoundingClientRect()
      setStage({
        centerX: inner.left - outer.left + inner.width / 2,
        centerY: inner.top - outer.top + inner.height / 2,
        diameter: inner.width,
      })
    }
    const observer = new ResizeObserver(measure)
    observer.observe(layer)
    observer.observe(disc)
    return () => observer.disconnect()
  }, [layer, disc])
  return stage
}

export type Perspective = 'earth' | 'sky'

interface MoonStageProps {
  phase: DayPhase
  orientation: MoonOrientation
  perspective: Perspective
  /** Seconds between playback steps, or zero while paused. */
  glideSeconds: number
  onPerspectiveChange: (perspective: Perspective) => void
}

const PERSPECTIVES: readonly { value: Perspective; text: string }[] = [
  { value: 'earth', text: 'Earth view' },
  { value: 'sky', text: 'Sky view' },
]

export function MoonStage({ phase, orientation, perspective, glideSeconds, onPerspectiveChange }: MoonStageProps) {
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const [disc, setDisc] = useState<HTMLElement | null>(null)
  const viewer = useRef<ViewerActions>(null)
  const stage = useStage(layer, disc)
  const [failed, setFailed] = useState(false)
  const animate = !useReducedMotion()
  const frame = useMemo(() => toViewFrame(orientation), [orientation])

  const onKeyDown = (event: KeyboardEvent) => {
    const action = KEY_ACTIONS[event.key]
    if (!action || !viewer.current || event.metaKey || event.ctrlKey || event.altKey) return
    event.preventDefault()
    action(viewer.current)
  }

  return (
    <>
      {/* The canvas spans the page so a zoomed Moon is never cropped. Input goes to the disc below. */}
      <div
        ref={setLayer}
        className="pointer-events-none absolute inset-x-0 top-0 h-[calc(46svh+3.5rem)] md:h-[calc(48svh+3.5rem)] lg:h-full"
      >
        {stage && disc && (
          <ErrorBoundary onError={() => setFailed(true)} fallback={<FlatMoon phase={phase} roll={orientation.roll} stage={stage} />}>
            <Suspense>
              <m.div className="size-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 1.2 }}>
                <MoonViewer ref={viewer} frame={frame} stage={stage} input={disc} animate={animate} glideSeconds={glideSeconds} />
              </m.div>
            </Suspense>
          </ErrorBoundary>
        )}
      </div>
      <div className="pointer-events-none relative flex flex-col items-center [grid-area:stage]">
        <div className="@container-size grid w-full flex-1 place-items-center">
          <div
            ref={setDisc}
            role="group"
            tabIndex={failed ? -1 : 0}
            aria-label={`The Moon on ${describeDay(phase)}. ${failed ? '' : 'Arrow keys rotate it, plus and minus zoom.'}`}
            onKeyDown={onKeyDown}
            className={`aspect-square w-[92cqmin] rounded-full ${failed ? '' : 'pointer-events-auto cursor-grab active:cursor-grabbing'}`}
          />
        </div>
        <div
          className="pointer-events-auto flex items-center gap-1 rounded-full bg-background/85"
        >
          <IconButton label="Zoom out" icon={ICONS.zoomOut} disabled={failed} onClick={() => viewer.current?.zoom(1 / ZOOM_STEP)} />
          <Tabs
            label="Point of view"
            value={perspective}
            options={PERSPECTIVES}
            onChange={(next) => {
              viewer.current?.resetCamera()
              onPerspectiveChange(next)
            }}
          />
          <IconButton label="Zoom in" icon={ICONS.zoomIn} disabled={failed} onClick={() => viewer.current?.zoom(ZOOM_STEP)} />
        </div>
      </div>
    </>
  )
}

/** Keeps the page useful when WebGL or a texture fails. */
function FlatMoon({ phase, roll, stage }: { phase: DayPhase; roll: number; stage: Stage }) {
  return (
    <div
      style={{ left: stage.centerX, top: stage.centerY, width: stage.diameter }}
      className="absolute -translate-1/2 text-center"
    >
      <div style={{ rotate: `${roll}deg` }}>
        <MoonIcon illumination={phase.illumination} waxing={phase.waxing} textured className="w-full" />
      </div>
      <p
        role="status"
        className="absolute inset-x-0 top-1/2 mx-auto w-fit rounded-lg bg-surface px-3 py-2 text-sm text-primary"
      >
        The 3D Moon could not load. Reload the page, or check that WebGL is on.
      </p>
    </div>
  )
}
