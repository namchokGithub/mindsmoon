import { OrbitControls } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useImperativeHandle, useRef, type ComponentRef, type Ref } from 'react'
import { MathUtils, Spherical, type PerspectiveCamera } from 'three'

/** Where the Moon belongs, in CSS pixels relative to the canvas. */
export interface Stage {
  readonly centerX: number
  readonly centerY: number
  readonly diameter: number
}

export interface ViewerActions {
  /** Multiplies the camera distance. */
  zoom: (factor: number) => void
  /** Orbits by radians east and down. */
  rotate: (east: number, down: number) => void
  resetCamera: () => void
}

export const HOME_DISTANCE = 8
const MIN_DISTANCE = 2
const MAX_DISTANCE = 16
const POLE_MARGIN = 0.01
const RATE = 6
const MAX_FRAME_SECONDS = 1 / 30

interface CameraRigProps {
  ref: Ref<ViewerActions>
  stage: Stage
  input: HTMLElement
  animate: boolean
}

export function CameraRig({ ref, stage, input, animate }: CameraRigProps) {
  const controls = useRef<ComponentRef<typeof OrbitControls>>(null)
  const shown = useRef(stage)
  /** Where a button is taking the camera, or null while the user is in control. */
  const destination = useRef<Spherical | null>(null)
  const invalidate = useThree((state) => state.invalidate)
  const size = useThree((state) => state.size)

  useEffect(() => invalidate(), [stage, size, invalidate])

  /** Continues from a move in progress, so quick repeats add up. */
  const nextDestination = () =>
    (destination.current ??= new Spherical().setFromVector3(controls.current!.object.position))

  useImperativeHandle(ref, () => ({
    zoom(factor) {
      const target = nextDestination()
      target.radius = MathUtils.clamp(target.radius * factor, MIN_DISTANCE, MAX_DISTANCE)
      invalidate()
    },
    rotate(east, down) {
      const target = nextDestination()
      target.theta += east
      target.phi = MathUtils.clamp(target.phi + down, POLE_MARGIN, Math.PI - POLE_MARGIN)
      invalidate()
    },
    resetCamera() {
      destination.current = new Spherical(HOME_DISTANCE, Math.PI / 2, 0)
      invalidate()
    },
  }))

  useFrame((state, delta) => {
    const camera = state.camera as PerspectiveCamera
    const step = animate ? 1 - Math.exp(-RATE * Math.min(delta, MAX_FRAME_SECONDS)) : 1

    const target = destination.current
    if (target) {
      const now = new Spherical().setFromVector3(camera.position)
      // Take the short way round, because the current angle always reads between -π and π.
      const turn = MathUtils.euclideanModulo(target.theta - now.theta + Math.PI, 2 * Math.PI) - Math.PI
      const arrived =
        step === 1 ||
        (Math.abs(target.radius - now.radius) < 1e-3 &&
          Math.abs(target.phi - now.phi) < 1e-4 &&
          Math.abs(turn) < 1e-4)
      if (arrived) {
        now.copy(target)
        destination.current = null
      } else {
        now.radius = MathUtils.lerp(now.radius, target.radius, step)
        now.phi = MathUtils.lerp(now.phi, target.phi, step)
        now.theta += turn * step
        invalidate()
      }
      camera.position.setFromSpherical(now)
      controls.current!.update()
    }

    const from = shown.current
    const settled =
      step === 1 ||
      (Math.abs(stage.centerX - from.centerX) < 0.1 &&
        Math.abs(stage.centerY - from.centerY) < 0.1 &&
        Math.abs(stage.diameter - from.diameter) < 0.1)
    const now = settled
      ? stage
      : {
          centerX: MathUtils.lerp(from.centerX, stage.centerX, step),
          centerY: MathUtils.lerp(from.centerY, stage.centerY, step),
          diameter: MathUtils.lerp(from.diameter, stage.diameter, step),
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
      onStart={() => {
        destination.current = null
      }}
    />
  )
}
