import * as m from 'motion/react-m'
import { lazy, Suspense, useMemo, useRef, useState } from 'react'
import { getOrbitGeometry } from '../astronomy/orbit'
import { ErrorBoundary } from '../error-boundary'
import type { OrbitActions, OrbitAngle } from '../orbit/OrbitViewer'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS, TextButton } from './controls'
import { pressViewerKey, ZOOM_STEP } from './viewer-keys'

const OrbitViewer = lazy(() => import('../orbit/OrbitViewer'))

const ANGLES: readonly { angle: OrbitAngle; text: string }[] = [
  { angle: 'tilted', text: 'Reset' },
  { angle: 'above', text: 'Above' },
  { angle: 'side', text: 'Side' },
]

export default function OrbitStage({ moment, glideSeconds }: { moment: Date; glideSeconds: number }) {
  const viewer = useRef<OrbitActions>(null)
  const [failed, setFailed] = useState(false)
  const animate = !useReducedMotion()
  const time = moment.getTime()
  const orbit = useMemo(() => getOrbitGeometry(new Date(time)), [time])
  return (
    <div className="relative flex min-w-0 flex-col items-center pt-10 [grid-area:stage]">
      <div
        role="group"
        tabIndex={failed ? -1 : 0}
        aria-label={`The Sun, the Earth and the Moon in 3D. ${failed ? '' : 'Arrow keys rotate the view, plus and minus zoom.'}`}
        onKeyDown={(event) => viewer.current && pressViewerKey(event, viewer.current, () => viewer.current?.view('tilted'))}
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
              <OrbitViewer ref={viewer} orbit={orbit} animate={animate} glideSeconds={glideSeconds} />
            </m.div>
          </Suspense>
        </ErrorBoundary>
      </div>
      <div className="flex items-center gap-1 rounded-full bg-background/85">
        <IconButton label="Zoom out" icon={ICONS.zoomOut} disabled={failed} onClick={() => viewer.current?.zoom(1 / ZOOM_STEP)} />
        {ANGLES.map(({ angle, text }) => (
          <TextButton key={angle} onClick={() => viewer.current?.view(angle)}>
            {text}
          </TextButton>
        ))}
        <IconButton label="Zoom in" icon={ICONS.zoomIn} disabled={failed} onClick={() => viewer.current?.zoom(ZOOM_STEP)} />
      </div>
    </div>
  )
}
