import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useImperativeHandle, useRef, type Ref } from 'react'
import { MathUtils, Spherical, Vector3, type PerspectiveCamera } from 'three'
import type { SurfacePoint } from '../astronomy/moon'
import { easeStep, MAX_FRAME_SECONDS, useCameraMoves, type CameraActions, type Controls } from './camera-moves'
import { flightStep } from './flight'
import { toViewDirection, type ViewFrame } from './view-frame'

/** Where the Moon belongs, in CSS pixels relative to the canvas. */
export interface Stage {
  readonly centerX: number
  readonly centerY: number
  readonly diameter: number
}

export interface ViewerActions extends CameraActions {
  resetCamera: () => void
  /** Flies over a point of the surface, at the usual distance. */
  flyTo: (point: SurfacePoint) => void
}

export interface CameraFocus {
  readonly feature: SurfacePoint
}

export const HOME_DISTANCE = 8
const MIN_DISTANCE = 2
const MAX_DISTANCE = 16
/** Close enough to show the surroundings of a feature, with the edge of the Moon still in view. */
const FEATURE_DISTANCE = 5

interface CameraRigProps {
  ref: Ref<ViewerActions>
  frame: ViewFrame
  focus: CameraFocus | null
  stage: Stage
  input: HTMLElement
  animate: boolean
  /** Fly to a new stage over this time. Zero eases into it. */
  flightSeconds: number
}

export function CameraRig({ ref, frame, focus, stage, input, animate, flightSeconds }: CameraRigProps) {
  const controls = useRef<Controls>(null)
  const shown = useRef(stage)
  const { actions, release, advance } = useCameraMoves(controls, MIN_DISTANCE, MAX_DISTANCE)
  const invalidate = useThree((state) => state.invalidate)
  const size = useThree((state) => state.size)

  useEffect(() => invalidate(), [stage, size, invalidate])
  const flown = useRef(0)
  useEffect(() => {
    flown.current = 0
  }, [stage, flightSeconds])

  const flyTo = (point: SurfacePoint, distance: number) => {
    const direction = new Vector3(...toViewDirection(frame, point))
    actions.moveTo(new Spherical().setFromVector3(direction.multiplyScalar(distance)))
  }
  useImperativeHandle(ref, () => ({
    ...actions,
    resetCamera: () => actions.moveTo(new Spherical(HOME_DISTANCE, Math.PI / 2, 0)),
    flyTo: (point) => flyTo(point, HOME_DISTANCE),
  }))
  // Here, and not in the page, because the camera may load long after the choice was made.
  useEffect(() => {
    if (focus) flyTo(focus.feature, FEATURE_DISTANCE)
  }, [focus])

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera
    const step = easeStep(animate, delta)
    advance(camera, step)

    const from = shown.current
    let approach = step
    if (animate && flightSeconds > 0) {
      const seconds = Math.min(delta, MAX_FRAME_SECONDS)
      flown.current += seconds
      approach = flightStep(flown.current, seconds, flightSeconds)
    }
    const settled =
      approach === 1 ||
      (Math.abs(stage.centerX - from.centerX) < 0.1 &&
        Math.abs(stage.centerY - from.centerY) < 0.1 &&
        Math.abs(stage.diameter - from.diameter) < 0.1)
    const now = settled
      ? stage
      : {
          centerX: MathUtils.lerp(from.centerX, stage.centerX, approach),
          centerY: MathUtils.lerp(from.centerY, stage.centerY, approach),
          diameter: MathUtils.lerp(from.diameter, stage.diameter, approach),
        }
    shown.current = now
    if (!settled) invalidate()

    // The canvas fills the page behind the panels. Shifting the projection, instead of the camera,
    // moves the Moon to its stage without changing the perspective it is seen from.
    const { width, height } = state.size
    const limb = 1 / Math.sqrt(HOME_DISTANCE ** 2 - 1)
    camera.zoom = ((now.diameter / height) * Math.tan(MathUtils.degToRad(camera.fov / 2))) / limb
    camera.setViewOffset(width, height, width / 2 - now.centerX, height / 2 - now.centerY, width, height)
  })

  return (
    <OrbitControls
      ref={controls}
      domElement={input}
      enablePan={false}
      enableDamping={animate}
      rotateSpeed={0.5}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      onStart={release}
    />
  )
}
