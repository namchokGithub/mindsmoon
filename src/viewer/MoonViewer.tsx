import { Canvas } from '@react-three/fiber'
import { Suspense, type Ref } from 'react'
import color2k from '../assets/moon-color-2k.webp'
import color4k from '../assets/moon-color-4k.webp'
import normal2k from '../assets/moon-normal-2k.webp'
import normal4k from '../assets/moon-normal-4k.webp'
import { ErrorBoundary } from '../error-boundary'
import { CameraRig, HOME_DISTANCE, type CameraFocus, type Stage, type ViewerActions } from './CameraRig'
import { Moon, type Projection } from './Moon'
import type { ViewFrame } from './view-frame'

interface MoonViewerProps {
  ref: Ref<ViewerActions>
  frame: ViewFrame
  stage: Stage
  /** Flies over a surface feature whenever this changes. */
  focus: CameraFocus | null
  /** Element that receives drag, wheel and pinch. */
  input: HTMLElement
  animate: boolean
  glideSeconds: number
  evenLight: boolean
  onDrawn?: (project: Projection) => void
}

/** Phones keep the 2k maps, which already exceed their screens and use a quarter of the memory. */
const LARGE_TEXTURES = window.matchMedia('(min-width: 768px)').matches

export default function MoonViewer({ ref, stage, focus, input, ...moon }: MoonViewerProps) {
  const { frame, animate } = moon
  const small = <Moon colorUrl={color2k} normalUrl={normal2k} {...moon} />
  return (
    <Canvas
      flat
      frameloop="demand"
      dpr={[1, 2]}
      camera={{ position: [0, 0, HOME_DISTANCE], fov: 20, near: 0.1, far: 40 }}
      resize={{ scroll: false }}
      style={{ pointerEvents: 'none' }}
      onCreated={({ gl, invalidate }) => {
        gl.domElement.addEventListener('webglcontextrestored', () => invalidate())
      }}
    >
      <CameraRig ref={ref} frame={frame} focus={focus} stage={stage} input={input} animate={animate} />
      <Suspense>
        {LARGE_TEXTURES ? (
          <ErrorBoundary fallback={small}>
            <Suspense fallback={small}>
              <Moon colorUrl={color4k} normalUrl={normal4k} {...moon} />
            </Suspense>
          </ErrorBoundary>
        ) : (
          small
        )}
      </Suspense>
    </Canvas>
  )
}
