import * as m from 'motion/react-m'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { getOrbitGeometry } from '../astronomy/orbit'
import { ErrorBoundary } from '../error-boundary'
import type { OrbitActions, OrbitAngle } from '../orbit/OrbitViewer'
import type { OrbitLayer } from '../modes'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS, Tabs } from './controls'
import { pressViewerKey, ZOOM_STEP } from './viewer-keys'

const OrbitViewer = lazy(() => import('../orbit/OrbitViewer'))

const ANGLES: readonly { value: OrbitAngle; text: string }[] = [
  { value: 'perspective', text: 'Perspective' },
  { value: 'top', text: 'Top' },
  { value: 'side', text: 'Side' },
]

interface OrbitStageProps {
  moment: Date
  layers: readonly OrbitLayer[]
  glideSeconds: number
}

export default function OrbitStage({ moment, layers, glideSeconds }: OrbitStageProps) {
  const viewer = useRef<OrbitActions>(null)
  /** Null once the user has turned the view away from all of them. */
  const [angle, setAngle] = useState<OrbitAngle | null>('perspective')
  const [failed, setFailed] = useState(false)
  const animate = !useReducedMotion()
  const time = moment.getTime()
  const orbit = useMemo(() => getOrbitGeometry(new Date(time)), [time])
  const view = (next: OrbitAngle) => {
    setAngle(next)
    viewer.current?.view(next)
  }
  return (
    <div className="relative flex min-w-0 flex-col items-center pt-10 pocket:pt-11 [grid-area:stage]">
      <div
        role="group"
        tabIndex={failed ? -1 : 0}
        aria-label={`The Sun, the Earth and the Moon in 3D. ${failed ? '' : 'Arrow keys rotate the view, plus and minus zoom.'}`}
        onKeyDown={(event) => {
          if (!viewer.current) return
          pressViewerKey(event, viewer.current, () => view('perspective'))
          if (event.defaultPrevented && event.key.startsWith('Arrow')) setAngle(null)
        }}
        className="min-h-0 w-full flex-1 cursor-grab overflow-hidden rounded-2xl active:cursor-grabbing"
      >
        <ErrorBoundary
          onError={() => setFailed(true)}
          fallback={
            <p role="status" className="grid size-full place-items-center text-sm text-primary">
              The 3D view could not load. Reload the page, or check that WebGL is on.
            </p>
          }
        >
          <Suspense>
            <m.div className="size-full" initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: 0.8 }}>
              <OrbitViewer
                ref={viewer}
                orbit={orbit}
                layers={layers}
                animate={animate}
                glideSeconds={glideSeconds}
                onAngle={setAngle}
              />
            </m.div>
          </Suspense>
        </ErrorBoundary>
      </div>
      <p className="py-1 text-center text-xs text-balance text-secondary pocket:h-5 pocket:py-0 pocket:leading-5 pocket:whitespace-nowrap">
        Earth and Moon drawn 10 times too large.<span className="pocket:hidden"> Distances and tilt to scale.</span>
      </p>
      <div className="flex items-center gap-1 rounded-full bg-background/85">
        <IconButton label="Zoom out" icon={ICONS.zoomOut} disabled={failed} onClick={() => viewer.current?.zoom(1 / ZOOM_STEP)} />
        <Tabs label="View" value={angle} options={ANGLES} onChange={view} />
        <IconButton label="Zoom in" icon={ICONS.zoomIn} disabled={failed} onClick={() => viewer.current?.zoom(ZOOM_STEP)} />
      </div>
    </div>
  )
}
