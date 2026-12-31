import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { DayPhase, MoonOrientation } from '../astronomy/moon'
import { ErrorBoundary } from '../error-boundary'
import { describeDay } from '../format'
import type { SurfaceView } from '../modes'
import type { SurfaceFeature } from '../surface/features'
import { useReducedMotion } from '../use-reduced-motion'
import type { Stage, ViewerActions } from '../viewer/CameraRig'
import type { Projection } from '../viewer/Moon'
import { FLIGHT_SECONDS } from '../viewer/flight'
import type MoonViewer from '../viewer/MoonViewer'
import { toViewFrame, toWelcomeFrame } from '../viewer/view-frame'
import { IconButton, ICONS, Tabs, TextButton } from './controls'
import { MoonPlaceholder } from './MoonPlaceholder'
import type { MarkerLayer } from './SurfaceMarkers'
import { useMoonSurface, type DetailState } from './use-moon-surface'
import { pressViewerKey, ZOOM_STEP } from './viewer-keys'

const SurfaceMarkers = lazy(() => import('./SurfaceMarkers'))

/** When waiting for the 3D Moon is worth a way out. */
const SLOW_MS = 6000

/**
 * Time for the finished 3D Moon to appear by itself. Only a connection that needs longer gets to see
 * the loading steps.
 */
const GRACE_MS = 2000
/** How far the Moon of the welcome has to fade in before the mascot can stand on it. */
const FOOTING_MS = 600
/** When `appear-late` in index.css shows the dark Moon of index.html. A script that comes later must carry on from it. */
const SHELL_MS = 1200
let opened = false

/** Whether the grace ran out before everything was `loaded`. It starts with the page, and again when the stage returns. */
function useLate(loaded: boolean): boolean {
  const [late, setLate] = useState(() => !opened && performance.now() >= SHELL_MS)
  const [deadline] = useState(() => (opened ? performance.now() : 0) + GRACE_MS)
  useEffect(() => {
    opened = true
    if (loaded || late) return
    const timer = setTimeout(() => setLate(true), deadline - performance.now())
    return () => clearTimeout(timer)
  }, [loaded, late, deadline])
  return late
}

type ViewerState = 'loading' | 'slow' | 'ready' | 'failed'

/** Loads the 3D Moon while `enabled`. React.lazy would remember a failed download and never try again. */
function useViewer(enabled: boolean) {
  const [Viewer, setViewer] = useState<typeof MoonViewer | null>(null)
  const [state, setState] = useState<ViewerState>('loading')
  const [attempt, setAttempt] = useState(0)
  useEffect(() => {
    if (!enabled) return
    let current = true
    setState('loading')
    const timer = setTimeout(() => setState((latest) => (latest === 'loading' ? 'slow' : latest)), SLOW_MS)
    import('../viewer/MoonViewer').then(
      (module) => current && setViewer(() => module.default),
      () => current && setState('failed'),
    )
    return () => {
      current = false
      clearTimeout(timer)
    }
  }, [enabled, attempt])
  return {
    Viewer: enabled && state !== 'failed' ? Viewer : null,
    state,
    attempt,
    onReady: useCallback(() => setState('ready'), []),
    onError: useCallback(() => setState('failed'), []),
    retry: useCallback(() => setAttempt((count) => count + 1), []),
  }
}

/** Tracks where the disc sits inside the canvas layer. The box around it can move it without a change of its size. */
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
    observer.observe(disc.parentElement!)
    return () => observer.disconnect()
  }, [layer, disc])
  return stage
}

/** The time of a flight that `welcome` has just started or ended, then zero. */
function useFlight(welcome: boolean): number {
  const [from, setFrom] = useState(welcome)
  const [flying, setFlying] = useState(false)
  // Set while rendering, so that the new target and its flight reach the viewer together.
  if (from !== welcome) {
    setFrom(welcome)
    setFlying(true)
  }
  useEffect(() => {
    if (!flying) return
    const timer = setTimeout(() => setFlying(false), FLIGHT_SECONDS * 1000)
    return () => clearTimeout(timer)
  }, [flying, from])
  return flying ? FLIGHT_SECONDS : 0
}

export type Perspective = 'earth' | 'sky'

interface MoonStageProps {
  phase: DayPhase
  orientation: MoonOrientation
  perspective: Perspective
  /** Seconds between playback steps, or zero while paused. */
  glideSeconds: number
  onPerspectiveChange: (perspective: Perspective) => void
  /** Turns the Moon into a map to explore. Null shows it as it is. */
  surface: SurfaceView | null
  onFeature: (feature: SurfaceFeature) => void
  /** Keeps the flat Moon and downloads nothing more. */
  simple: boolean
  onSimpleChange: (simple: boolean) => void
  /** The welcome covers the page, and the Moon takes the place of `horizon` in it. */
  welcome: boolean
  horizon: HTMLElement | null
  /** Whether the Moon of the welcome is in sight and in place, for the mascot. Must be stable. */
  onLanded: (landed: boolean) => void
}

const PERSPECTIVES: readonly { value: Perspective; text: string }[] = [
  { value: 'earth', text: 'Earth view' },
  { value: 'sky', text: 'Sky view' },
]

export function MoonStage(props: MoonStageProps) {
  const { phase, orientation, perspective, glideSeconds, onPerspectiveChange, surface, onFeature, simple, onSimpleChange, welcome, horizon, onLanded } = props
  const [layer, setLayer] = useState<HTMLElement | null>(null)
  const [disc, setDisc] = useState<HTMLElement | null>(null)
  const viewer = useRef<ViewerActions>(null)
  const stage = useStage(layer, welcome ? horizon : disc)
  const animate = !useReducedMotion()
  const flight = useFlight(welcome)
  const flightSeconds = animate ? flight : 0
  const frame = useMemo(() => {
    const fromEarth = toViewFrame(orientation)
    return welcome ? toWelcomeFrame(fromEarth) : fromEarth
  }, [orientation, welcome])

  const { Viewer, state, attempt, onReady, onError, retry } = useViewer(!simple)
  const ready = Viewer !== null && state === 'ready'
  // The 3D Moon comes first, so that its download does not share the connection.
  const { preview, surface: pictures, complete, detail, retry: retryDetail } = useMoonSurface(Viewer !== null)
  const late = useLate(complete)

  const exploring = surface !== null
  // The other modes look at the Moon from the front.
  const wasExploring = useRef(exploring)
  useEffect(() => {
    if (wasExploring.current && !exploring) viewer.current?.resetCamera()
    wasExploring.current = exploring
  }, [exploring])

  const wasWelcome = useRef(welcome)
  useEffect(() => {
    if (wasWelcome.current !== welcome) viewer.current?.resetCamera()
    wasWelcome.current = welcome
  }, [welcome])

  const flying = flightSeconds > 0
  const landed = welcome && !flying && (ready || late || simple || state === 'failed')
  /** After a flight the Moon is in full view, with no fade to wait for. */
  const flew = useRef(false)
  useEffect(() => {
    if (flying) flew.current = true
    if (!landed) return
    const timer = setTimeout(() => onLanded(true), flew.current || !animate ? 0 : FOOTING_MS)
    return () => {
      clearTimeout(timer)
      onLanded(false)
    }
  }, [flying, landed, animate, onLanded])

  const markers = useRef<MarkerLayer>(null)
  /** Kept for markers that load after the last drawing. */
  const projection = useRef<Projection | null>(null)
  const onDrawn = useCallback((project: Projection) => {
    projection.current = project
    markers.current?.place(project)
  }, [])

  return (
    <>
      {/* The canvas spans the page so a zoomed Moon is never cropped. Input goes to the disc below. */}
      <div
        ref={setLayer}
        className="moon-sky pointer-events-none absolute inset-x-0 top-0"
      >
        {stage && (late || simple || state === 'failed') && (
          <MoonPlaceholder
            stage={stage}
            frame={frame}
            evenLight={surface?.evenLight ?? false}
            preview={preview}
            covered={ready}
            loading={!welcome && !simple && state !== 'failed' && (!ready || detail.status === 'loading')}
            progress={detail.status === 'loading' ? detail.progress : 1}
            flightSeconds={flightSeconds}
          />
        )}
        {Viewer && stage && disc && pictures && (late || complete) && (
          <ErrorBoundary key={attempt} onError={onError} fallback={null}>
            <div
              className={`absolute inset-0 transition-opacity motion-reduce:transition-none ${late ? 'duration-700' : welcome ? 'duration-1200 ease-out' : 'duration-300'} ${ready ? '' : 'opacity-0'}`}
            >
              <Viewer
                ref={viewer}
                surface={pictures}
                frame={frame}
                stage={stage}
                input={disc}
                animate={animate}
                glideSeconds={glideSeconds}
                flightSeconds={flightSeconds}
                focus={surface?.choice ?? null}
                evenLight={surface?.evenLight ?? false}
                onReady={onReady}
                onDrawn={exploring ? onDrawn : undefined}
              />
            </div>
          </ErrorBoundary>
        )}
      </div>
      <div className="reveal pointer-events-none relative flex flex-col items-center pt-10 pocket:pt-11 [--reveal-delay:0.9s] [grid-area:stage]">
        <div className="@container-size grid w-full flex-1 place-items-center">
          <div
            ref={setDisc}
            role="group"
            tabIndex={ready ? 0 : -1}
            aria-label={`The Moon on ${describeDay(phase)}. ${ready ? 'Arrow keys rotate it, plus and minus zoom.' : ''}`}
            onKeyDown={(event) => viewer.current && pressViewerKey(event, viewer.current, viewer.current.resetCamera)}
            className={`aspect-square w-[92cqmin] rounded-full ${ready ? 'pointer-events-auto cursor-grab active:cursor-grabbing' : ''}`}
          >
            {surface && stage && layer && ready && (
              <ErrorBoundary fallback={null}>
                <Suspense>
                  <SurfaceMarkers ref={markers} projection={projection} view={surface} stage={stage} canvas={layer} onSelect={onFeature} />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
        </div>
        <LoadingStatus
          simple={simple}
          viewer={state}
          detail={detail}
          onSimpleChange={onSimpleChange}
          onRetry={state === 'failed' ? retry : retryDetail}
          // The button goes away when pressed, and would take the keyboard focus with it.
          onAct={() => disc?.focus()}
        />
        <div className="pointer-events-auto relative z-1 flex items-center gap-1 rounded-full bg-background/85">
          <IconButton label="Zoom out" icon={ICONS.zoomOut} disabled={!ready} onClick={() => viewer.current?.zoom(1 / ZOOM_STEP)} />
          {exploring ? (
            <>
              <TextButton disabled={!ready} onClick={() => viewer.current?.flyTo({ longitude: 0, latitude: 0 })}>
                Near side
              </TextButton>
              <TextButton disabled={!ready} onClick={() => viewer.current?.flyTo({ longitude: 180, latitude: 0 })}>
                Far side
              </TextButton>
            </>
          ) : (
            <Tabs
              label="Point of view"
              value={perspective}
              options={PERSPECTIVES}
              onChange={(next) => {
                viewer.current?.resetCamera()
                onPerspectiveChange(next)
              }}
            />
          )}
          <IconButton label="Zoom in" icon={ICONS.zoomIn} disabled={!ready} onClick={() => viewer.current?.zoom(ZOOM_STEP)} />
        </div>
      </div>
    </>
  )
}

interface LoadingStatusProps {
  simple: boolean
  viewer: ViewerState
  detail: DetailState
  onSimpleChange: (simple: boolean) => void
  onRetry: () => void
  onAct: () => void
}

/** One line in a place of its own: a row above the controls, or the gap below them on small screens. */
function LoadingStatus({ simple, viewer, detail, onSimpleChange, onRetry, onAct }: LoadingStatusProps) {
  const describe = (): { text: string; percent?: number; action?: string; onAction?: () => void } | null => {
    if (simple) return { text: 'Simple Moon', action: 'Show in 3D', onAction: () => onSimpleChange(false) }
    if (viewer === 'failed') return { text: 'The 3D Moon could not load.', action: 'Try again', onAction: onRetry }
    if (viewer === 'slow') {
      return { text: 'The 3D Moon is still loading.', action: 'Keep the simple Moon', onAction: () => onSimpleChange(true) }
    }
    if (viewer === 'loading') return { text: 'Loading the 3D Moon' }
    if (detail.status === 'failed') return { text: 'Fine detail could not load.', action: 'Try again', onAction: onRetry }
    if (detail.status === 'loading') {
      return { text: 'Adding detail', percent: detail.progress === null ? undefined : Math.floor(detail.progress * 100) }
    }
    return null
  }
  const line = describe()
  return (
    <div
      role="status"
      className="z-1 flex h-6 items-center justify-center text-xs whitespace-nowrap text-secondary max-lg:absolute max-lg:top-full pocket:static pocket:h-5"
    >
      {line && (
        <p key={line.text} className={`flex items-center gap-1 ${line.action ? '' : 'appear-late'}`}>
          {line.text}
          {/* Announcing every percent would drown out everything else. */}
          {line.percent !== undefined && <span aria-hidden="true">{line.percent}%</span>}
          {line.action && (
            <button
              type="button"
              onClick={() => {
                line.onAction?.()
                onAct()
              }}
              className="pointer-events-auto relative h-6 rounded-full px-2 before:absolute before:inset-x-0 before:-top-5 before:bottom-0 font-medium text-primary transition-colors hover:text-highlight"
            >
              {line.action}
            </button>
          )}
        </p>
      )}
    </div>
  )
}
