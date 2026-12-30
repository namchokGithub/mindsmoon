import { Canvas } from '@react-three/fiber'
import type { Ref } from 'react'
import { CameraRig, HOME_DISTANCE, type CameraFocus, type Stage, type ViewerActions } from './CameraRig'
import { Moon, type Projection } from './Moon'
import type { MoonSurface } from './moon-textures'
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
  flightSeconds: number
  evenLight: boolean
  surface: MoonSurface
  onReady: () => void
  onDrawn?: (project: Projection) => void
}

export default function MoonViewer({ ref, stage, focus, input, ...moon }: MoonViewerProps) {
  const { frame, animate, flightSeconds } = moon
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
      <CameraRig ref={ref} frame={frame} focus={focus} stage={stage} input={input} animate={animate} flightSeconds={flightSeconds} />
      <Moon {...moon} />
    </Canvas>
  )
}
