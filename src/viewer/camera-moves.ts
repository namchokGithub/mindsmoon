import type { OrbitControls } from '@react-three/drei'
import { useThree } from '@react-three/fiber'
import { useMemo, useRef, type ComponentRef, type RefObject } from 'react'
import { MathUtils, Spherical, type Camera } from 'three'

export interface CameraActions {
  /** Multiplies the camera distance. */
  zoom: (factor: number) => void
  /** Orbits by radians east and down. */
  rotate: (east: number, down: number) => void
  /** Flies to a distance and direction: `phi` from the north, `theta` east of the front. */
  moveTo: (destination: Spherical) => void
}

interface CameraMoves {
  readonly actions: CameraActions
  /** Leaves the camera to the user. */
  readonly release: () => void
  /** Moves the camera for one frame. `step` is the share of the way left to cover, 0 to 1. */
  readonly advance: (camera: Camera, step: number) => void
}

export type Controls = ComponentRef<typeof OrbitControls>

const POLE_MARGIN = 0.01

/** Smooth camera moves for buttons and keys, next to the controls that follow a drag. */
export function useCameraMoves(controls: RefObject<Controls | null>, minDistance: number, maxDistance: number): CameraMoves {
  /** Where a button is taking the camera, or null while the user is in control. */
  const destination = useRef<Spherical | null>(null)
  const invalidate = useThree((state) => state.invalidate)
  return useMemo(() => {
    /** Continues from a move in progress, so quick repeats add up. */
    const next = () => (destination.current ??= new Spherical().setFromVector3(controls.current!.object.position))
    return {
      actions: {
        zoom(factor) {
          const target = next()
          target.radius = MathUtils.clamp(target.radius * factor, minDistance, maxDistance)
          invalidate()
        },
        rotate(east, down) {
          const target = next()
          target.theta += east
          target.phi = MathUtils.clamp(target.phi + down, POLE_MARGIN, Math.PI - POLE_MARGIN)
          invalidate()
        },
        moveTo({ radius, phi, theta }) {
          destination.current = new Spherical(radius, MathUtils.clamp(phi, POLE_MARGIN, Math.PI - POLE_MARGIN), theta)
          invalidate()
        },
      },
      release() {
        destination.current = null
      },
      advance(camera, step) {
        const target = destination.current
        if (!target) return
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
      },
    }
  }, [controls, minDistance, maxDistance, invalidate])
}

const RATE = 6
/** After an idle spell the first frame reports the whole idle time, which would skip the motion. */
export const MAX_FRAME_SECONDS = 1 / 30

/** How long a glide of playback lasts, in steps. Longer than one, so that it still moves when the next step comes. */
export const GLIDE_STEPS = 1.5

/** The share of the remaining way to cover in a frame, or all of it without animation. */
export const easeStep = (animate: boolean, delta: number, rate = RATE) =>
  animate ? 1 - Math.exp(-rate * Math.min(delta, MAX_FRAME_SECONDS)) : 1
