import { OrbitControls } from '@react-three/drei'
import { Canvas, useFrame, useThree } from '@react-three/fiber'
import { useEffect, useImperativeHandle, useMemo, useRef, type ReactNode, type Ref } from 'react'
import { MathUtils, Spherical, Vector3, type Fog } from 'three'
import type { OrbitGeometry } from '../astronomy/orbit'
import type { OrbitLayer } from '../modes'
import { easeStep, useCameraMoves, type CameraActions, type Controls } from '../viewer/camera-moves'
import { shortTurn } from '../viewer/view-frame'
import { Bodies, DistanceLine, HeightLine } from './Bodies'
import { GRID_ANGLES, LABELLED_RINGS, LabelMover, Labels } from './Labels'
import { Layer, type LayerShares } from './Layer'
import { EarthShadow, OrbitPath, PolarGrid, ReferencePlane, Sunlight } from './reference'
import { onPlane, PLANE_RADIUS, token, toScene } from './scale'

export type OrbitAngle = 'perspective' | 'top' | 'side'

export interface OrbitActions extends CameraActions {
  view: (angle: OrbitAngle) => void
}

const MIN_DISTANCE = 4
const MAX_DISTANCE = 40
const HOME_DISTANCE = 15
const FIELD_OF_VIEW = 40
/** Half the width that the start view must hold, from the Earth to the arrows of sunlight. */
const HALF_WIDTH = 7

/** Camera angles from the north of the ecliptic, and around it. The Sun stays on the right. */
const ANGLES: Record<OrbitAngle, { phi: number; theta: number }> = {
  perspective: { phi: 1.05, theta: 0.35 },
  top: { phi: 0, theta: 0 },
  side: { phi: Math.PI / 2, theta: 0 },
}
/** Close enough to a view to count as it, in radians. */
const SAME_ANGLE = 0.02

function matchAngle(position: Vector3): OrbitAngle | null {
  const { phi, theta } = new Spherical().setFromVector3(position)
  const match = Object.entries(ANGLES).find(
    ([, angle]) => Math.abs(angle.phi - phi) < SAME_ANGLE && Math.abs(shortTurn(angle.theta, theta)) < SAME_ANGLE,
  )
  return match ? (match[0] as OrbitAngle) : null
}

interface OrbitViewerProps {
  ref: Ref<OrbitActions>
  orbit: OrbitGeometry
  layers: readonly OrbitLayer[]
  animate: boolean
  glideSeconds: number
  /** Tells which view the user left the camera in, or null for another. */
  onAngle: (angle: OrbitAngle | null) => void
}

export default function OrbitViewer({ ref, orbit, layers, animate, glideSeconds, onAngle }: OrbitViewerProps) {
  const labels = useRef<SVGSVGElement>(null)
  const shares = useRef<LayerShares>({})
  const layer = (name: OrbitLayer, content: ReactNode) => (
    <Layer name={name} shown={layers.includes(name)} animate={animate} shares={shares}>
      {content}
    </Layer>
  )
  return (
    <div className="relative size-full">
      <Canvas
        frameloop="demand"
        dpr={[1, 2]}
        camera={{
          fov: FIELD_OF_VIEW,
          near: 0.1,
          far: 100,
          position: new Vector3().setFromSphericalCoords(HOME_DISTANCE, ANGLES.perspective.phi, ANGLES.perspective.theta),
        }}
        resize={{ scroll: false }}
        onCreated={({ gl, invalidate }) => {
          gl.domElement.addEventListener('webglcontextrestored', () => invalidate())
        }}
      >
        <Rig ref={ref} animate={animate} onAngle={onAngle} />
        <DepthFade />
        <ambientLight intensity={0.3} />
        <directionalLight position={[50, 0, 0]} intensity={5} />
        <object3D name="Earth" />
        {layer('plane', <ReferencePlane />)}
        <object3D name="Ecliptic plane" position={onPlane(235, PLANE_RADIUS)} />
        {layer('grid', <PolarGrid />)}
        {GRID_ANGLES.map((angle) => (
          <object3D key={angle} name={`${angle}°`} position={onPlane(angle, PLANE_RADIUS + 0.3)} />
        ))}
        {LABELLED_RINGS.map((radius) => (
          <object3D key={radius} name={`${radius}00,000 km`} position={onPlane(315, radius)} />
        ))}
        {layer('shadow', <EarthShadow />)}
        <object3D name="Earth’s shadow" position={[-2.6, 0, 0]} />
        {layer('sunlight', <Sunlight />)}
        {/* Beside a ray, from above as well as from the side. */}
        <object3D name="Sunlight" position={[5.8, 0.35, -3.35]} />
        <Bodies
          orbit={orbit}
          animate={animate}
          glideSeconds={glideSeconds}
          turning={
            <>
              {layer('path', <OrbitPath orbit={orbit} />)}
              <object3D name="Ascending node" position={toScene(orbit.ascending)} />
              <object3D name="Descending node" position={toScene(orbit.descending)} />
              <object3D name="Nearest" position={toScene(orbit.nearest)} />
              <object3D name="Farthest" position={toScene(orbit.farthest)} />
            </>
          }
          toMoon={
            <>
              {layer('distance', <DistanceLine />)}
              <object3D name="Distance" position={[0.6, 0, 0]} />
            </>
          }
          toPlane={layer('plane', <HeightLine />)}
        />
        <LabelMover layer={labels} shares={shares} />
      </Canvas>
      <Labels ref={labels} orbit={orbit} />
    </div>
  )
}

interface RigProps {
  ref: Ref<OrbitActions>
  animate: boolean
  onAngle: (angle: OrbitAngle | null) => void
}

function Rig({ ref, animate, onAngle }: RigProps) {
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
      onEnd={() => onAngle(matchAngle(camera.position))}
    />
  )
}

/** Dims the far side of the orbit, by the distance from the camera. From above, nothing is farther. */
function DepthFade() {
  const fog = useRef<Fog>(null)
  const color = useMemo(() => token('background'), [])
  useFrame(({ camera }) => {
    const distance = camera.position.length()
    fog.current!.near = distance - 2
    fog.current!.far = distance + 7
  })
  return <fog ref={fog} attach="fog" args={[color, 1, 100]} />
}
