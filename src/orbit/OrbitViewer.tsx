import { Line, OrbitControls, useTexture } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useImperativeHandle, useMemo, useRef, type Ref, type RefObject } from 'react'
import { MathUtils, Matrix4, Quaternion, Spherical, SRGBColorSpace, Vector3, type Group, type Texture } from 'three'
import earthMap from '../assets/earth-2k.avif'
import moonMap from '../assets/moon-color-2k.avif'
import type { OrbitGeometry, OrbitPoint } from '../astronomy/orbit'
import { easeStep, useCameraMoves, type CameraActions, type Controls } from '../viewer/camera-moves'

export type OrbitAngle = 'tilted' | 'above' | 'side'

export interface OrbitActions extends CameraActions {
  view: (angle: OrbitAngle) => void
}

/** Scene units for each kilometre. The Moon's orbit is about 3.8 units wide each way. */
const UNITS_PER_KM = 1e-5
/** True sizes would be dots. The panel tells readers about this factor. */
export const BODY_SCALE = 10
const EARTH_RADIUS = 6371 * UNITS_PER_KM * BODY_SCALE
const MOON_RADIUS = 1737.4 * UNITS_PER_KM * BODY_SCALE
const PLANE_RADIUS = 4.6

const MIN_DISTANCE = 4
const MAX_DISTANCE = 40
const HOME_DISTANCE = 15
const FIELD_OF_VIEW = 40
/** Half the width that the start view must hold, from the Earth to the arrows of sunlight. */
const HALF_WIDTH = 7

/** Camera angles from the north of the ecliptic, and around it. The Sun stays on the right. */
const ANGLES: Record<OrbitAngle, { phi: number; theta: number }> = {
  tilted: { phi: 1.05, theta: 0.35 },
  above: { phi: 0, theta: 0 },
  side: { phi: Math.PI / 2, theta: 0 },
}

/** The north of the ecliptic points up. */
const toScene = ([x, y, z]: OrbitPoint, scale = UNITS_PER_KM) => new Vector3(x * scale, z * scale, -y * scale)

const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--moon-${name}`).trim()

interface OrbitViewerProps {
  ref: Ref<OrbitActions>
  orbit: OrbitGeometry
  animate: boolean
  glideSeconds: number
}

export default function OrbitViewer({ ref, orbit, animate, glideSeconds }: OrbitViewerProps) {
  const labels = useRef<HTMLDivElement>(null)
  return (
    <div className="relative size-full">
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{ fov: FIELD_OF_VIEW, near: 0.1, far: 100, position: new Vector3().setFromSphericalCoords(HOME_DISTANCE, ANGLES.tilted.phi, ANGLES.tilted.theta) }}
        resize={{ scroll: false }}
        onCreated={({ gl, invalidate }) => {
          gl.domElement.addEventListener('webglcontextrestored', () => invalidate())
        }}
      >
        <Rig ref={ref} animate={animate} />
        <ambientLight intensity={0.3} />
        <directionalLight position={[50, 0, 0]} intensity={5} />
        <Sunlight />
        <EclipticPlane orbit={orbit} />
        <Bodies orbit={orbit} animate={animate} glideSeconds={glideSeconds} />
        <LabelMover layer={labels} />
      </Canvas>
      <div ref={labels} aria-hidden="true" className="pointer-events-none absolute inset-0">
        {LABELS.map((label) => (
          <span
            key={label}
            style={{ visibility: 'hidden' }}
            className="absolute top-0 left-0 rounded bg-background/70 px-1 text-xs whitespace-nowrap text-primary select-none"
          >
            {label}
          </span>
        ))}
      </div>
    </div>
  )
}

function Rig({ ref, animate }: { ref: Ref<OrbitActions>; animate: boolean }) {
  const controls = useRef<Controls>(null)
  const { actions, release, advance } = useCameraMoves(controls, MIN_DISTANCE, MAX_DISTANCE)
  const { width, height } = useThree((state) => state.size)
  const fitting = (HALF_WIDTH * height) / (width * Math.tan(MathUtils.degToRad(FIELD_OF_VIEW / 2)))
  const distance = Math.min(Math.max(HOME_DISTANCE, fitting), MAX_DISTANCE)
  const view = (angle: OrbitAngle) => actions.moveTo(new Spherical(distance, ANGLES[angle].phi, ANGLES[angle].theta))
  useImperativeHandle(ref, () => ({ ...actions, view }))
  const camera = useThree((state) => state.camera)
  const invalidate = useThree((state) => state.invalidate)
  useEffect(() => {
    camera.position.setLength(distance)
    invalidate()
  }, [camera, distance, invalidate])
  useFrame((state, delta) => advance(state.camera, easeStep(animate, delta)))
  return (
    <OrbitControls
      ref={controls}
      enablePan={false}
      enableDamping={animate}
      rotateSpeed={0.5}
      minDistance={MIN_DISTANCE}
      maxDistance={MAX_DISTANCE}
      onStart={release}
    />
  )
}

const LABELS = ['Moon', 'Earth', 'Sunlight', 'Crosses north', 'Crosses south', 'Earth’s shadow'] as const
type LabelText = (typeof LABELS)[number]
const LABEL_HEIGHT = 18

/** The point in the scene that a label follows. */
function Anchor({ label, position }: { label: LabelText; position: Vector3 | [number, number, number] }) {
  return <object3D name={label} position={position} />
}

/** Moves the labels after each drawing. Where two would overlap, the one listed first stays. */
function LabelMover({ layer }: { layer: RefObject<HTMLDivElement | null> }) {
  const scene = useThree((state) => state.scene)
  const size = useThree((state) => state.size)
  useEffect(() => {
    const point = new Vector3()
    scene.onAfterRender = (_renderer, _scene, camera) => {
      const taken: { x: number; y: number; width: number }[] = []
      LABELS.forEach((label, i) => {
        const element = layer.current?.children[i] as HTMLElement | undefined
        const anchor = scene.getObjectByName(label)
        if (!element || !anchor) return
        anchor.getWorldPosition(point).project(camera)
        const [x, y] = [((point.x + 1) / 2) * size.width, ((1 - point.y) / 2) * size.height]
        const width = element.offsetWidth
        // Beyond the far plane, or behind the camera, where projection turns a point around.
        const free = point.z <= 1 && taken.every(
          (other) => Math.abs(other.y - y) >= LABEL_HEIGHT || Math.abs(other.x - x) >= (other.width + width) / 2,
        )
        if (free) taken.push({ x, y, width })
        element.style.visibility = free ? '' : 'hidden'
        element.style.transform = `translate(${x}px, ${y}px) translate(-50%, -50%)`
      })
    }
    return () => {
      scene.onAfterRender = () => {}
    }
  }, [scene, size, layer])
  return null
}

/** Parallel rays, because the Sun is about 390 times farther away than the Moon. */
function Sunlight() {
  const color = token('highlight')
  return (
    <group>
      {[-3, -1, 1, 3].map((z) => (
        <group key={z} position={[0, 0, z]}>
          <Line points={[[6.2, 0, 0], [5.2, 0, 0]]} color={color} lineWidth={1.5} transparent opacity={0.7} />
          <mesh position={[5.1, 0, 0]} rotation-z={Math.PI / 2}>
            <coneGeometry args={[0.09, 0.26, 12]} />
            <meshBasicMaterial color={color} transparent opacity={0.7} />
          </mesh>
        </group>
      ))}
      <Anchor label="Sunlight" position={[5.7, 0, 0]} />
    </group>
  )
}

/** The plane of the Earth's orbit, the Moon's tilted path, and where the two cross. */
function EclipticPlane({ orbit }: { orbit: OrbitGeometry }) {
  const path = useMemo(() => orbit.path.map((point) => toScene(point)), [orbit])
  const colors = useMemo(() => {
    const above = token('highlight')
    const below = token('secondary')
    return { above, below, border: token('border'), secondary: below }
  }, [])
  // The stretch north of the plane is bright, the one south of it is dim.
  const stretches = useMemo(() => {
    const parts: { north: boolean; points: Vector3[] }[] = []
    path.forEach((point, i) => {
      const north = point.y >= 0
      const part = parts.at(-1)
      if (part?.north === north) part.points.push(point)
      else parts.push({ north, points: i > 0 ? [path[i - 1]!, point] : [point] })
    })
    return parts.filter(({ points }) => points.length > 1)
  }, [path])
  const node = MathUtils.degToRad(orbit.nodeFromSun)
  const crossing = (angle: number, radius: number): OrbitPoint => [Math.cos(angle) * radius, Math.sin(angle) * radius, 0]
  const ends = [toScene(crossing(node, 4.2), 1), toScene(crossing(node + Math.PI, 4.2), 1)] as const
  const labels = [toScene(crossing(node, 5.1), 1), toScene(crossing(node + Math.PI, 5.1), 1)] as const
  return (
    <group>
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[PLANE_RADIUS, 96]} />
        <meshBasicMaterial color={colors.secondary} transparent opacity={0.08} depthWrite={false} side={2} />
      </mesh>
      <mesh rotation-x={-Math.PI / 2}>
        <ringGeometry args={[PLANE_RADIUS - 0.02, PLANE_RADIUS, 96]} />
        <meshBasicMaterial color={colors.border} side={2} />
      </mesh>
      {stretches.map(({ north, points }, i) => (
        <Line key={i} points={points} color={north ? colors.above : colors.below} lineWidth={north ? 2 : 1.5} />
      ))}
      <Line points={[...ends]} color={colors.secondary} lineWidth={1} dashed dashSize={0.12} gapSize={0.1} />
      <Line points={[[0, 0, 0], [-PLANE_RADIUS, 0, 0]]} color={colors.border} lineWidth={3} />
      <Anchor label="Crosses north" position={labels[0]} />
      <Anchor label="Crosses south" position={labels[1]} />
      <Anchor label="Earth’s shadow" position={[-2.2, -0.35, 0]} />
    </group>
  )
}

const shortTurn = (from: number, to: number) => MathUtils.euclideanModulo(to - from + Math.PI, 2 * Math.PI) - Math.PI
const SETTLED = 1e-4

interface BodiesProps {
  orbit: OrbitGeometry
  animate: boolean
  glideSeconds: number
}

function Bodies({ orbit, animate, glideSeconds }: BodiesProps) {
  const moon = useRef<Group>(null)
  const earth = useRef<Group>(null)
  const invalidate = useThree((state) => state.invalidate)
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  const [earthTexture, moonTexture] = useTexture([earthMap, moonMap], (textures) => {
    for (const texture of textures as Texture[]) {
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = Math.min(anisotropy, 8)
    }
  }) as [Texture, Texture]

  const target = useMemo(() => {
    const [x, y, z] = orbit.moon
    const pole = toScene(orbit.earthPole, 1)
    const greenwich = toScene(orbit.greenwich, 1)
    return {
      angle: Math.atan2(y, x),
      radius: Math.hypot(x, y) * UNITS_PER_KM,
      height: z * UNITS_PER_KM,
      spin: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(greenwich, pole, greenwich.clone().cross(pole))),
    }
  }, [orbit])
  const shown = useRef({ ...target, spin: target.spin.clone() })
  const leftover = useRef(0)
  useEffect(() => {
    leftover.current = glideSeconds
    invalidate()
  }, [target, glideSeconds, invalidate])

  useFrame((_, delta) => {
    const now = shown.current
    const seconds = Math.min(delta, 1 / 30)
    let step = easeStep(animate, delta, 5)
    if (animate && glideSeconds > 0) {
      step = Math.min(seconds / Math.max(leftover.current, seconds), 1)
      leftover.current -= seconds
    }
    const turn = shortTurn(now.angle, target.angle)
    const settled =
      step === 1 ||
      (Math.abs(turn) < SETTLED && Math.abs(target.radius - now.radius) < SETTLED && now.spin.angleTo(target.spin) < 1e-3)
    const share = settled ? 1 : step
    now.angle += turn * share
    now.radius = MathUtils.lerp(now.radius, target.radius, share)
    now.height = MathUtils.lerp(now.height, target.height, share)
    now.spin.slerp(target.spin, share)
    // The near side, which three.js draws at +x, always faces the Earth.
    moon.current!.position.set(Math.cos(now.angle) * now.radius, now.height, -Math.sin(now.angle) * now.radius)
    moon.current!.rotation.y = now.angle + Math.PI
    earth.current!.quaternion.copy(now.spin)
    if (!settled) invalidate()
  })

  return (
    <>
      <group ref={earth}>
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS, 96, 48]} />
          <meshLambertMaterial map={earthTexture} />
        </mesh>
      </group>
      <Anchor label="Earth" position={[0, -EARTH_RADIUS - 0.35, 0]} />
      <group ref={moon}>
        <mesh>
          <sphereGeometry args={[MOON_RADIUS, 48, 24]} />
          <meshLambertMaterial map={moonTexture} />
        </mesh>
        <Anchor label="Moon" position={[0, MOON_RADIUS + 0.3, 0]} />
      </group>
    </>
  )
}
