import { Line } from '@react-three/drei'
import { useEffect, useMemo } from 'react'
import { BufferGeometry, CylinderGeometry, Float32BufferAttribute } from 'three'
import type { OrbitGeometry } from '../astronomy/orbit'
import { EARTH_KM, onPlane, PLANE_RADIUS, token, toScene, UNITS_PER_KM } from './scale'

/** What stands still while the Moon moves. Lines take the fog, which dims what is far from the camera. */
const LINE = { transparent: true, fog: true, toneMapped: false } as const

/** The plane of the Earth's orbit. */
export function ReferencePlane() {
  const colors = useMemo(() => ({ fill: token('primary'), rim: token('secondary') }), [])
  const rim = useMemo(() => Array.from({ length: 145 }, (_, i) => onPlane(i * 2.5, PLANE_RADIUS)), [])
  return (
    <>
      <mesh rotation-x={-Math.PI / 2} renderOrder={-2}>
        <circleGeometry args={[PLANE_RADIUS, 96]} />
        <meshBasicMaterial color={colors.fill} transparent opacity={0.05} depthWrite={false} side={2} toneMapped={false} />
      </mesh>
      <Line points={rim} color={colors.rim} lineWidth={1} opacity={0.7} {...LINE} />
    </>
  )
}

export const GRID_RINGS = [1, 2, 3, 4] as const

/** True distances and angles on the reference plane: a ring each 100,000 km, a spoke each 30° from the Sun. */
export function PolarGrid() {
  const color = useMemo(() => token('orbit'), [])
  const rings = useMemo(
    () => GRID_RINGS.map((radius) => Array.from({ length: 121 }, (_, i) => onPlane(i * 3, radius))),
    [],
  )
  const spokes = useMemo(
    () => Array.from({ length: 12 }, (_, i) => [onPlane(i * 30, 1), onPlane(i * 30, PLANE_RADIUS)]).flat(),
    [],
  )
  return (
    <>
      {rings.map((points, i) => (
        <Line key={i} points={points} color={color} lineWidth={1} {...LINE} />
      ))}
      <Line points={spokes} segments color={color} lineWidth={1} {...LINE} />
    </>
  )
}

const BARB = 0.13
/** Where the rays pass, above the reference plane and across it. */
const RAYS = [[0, -3], [0, -1], [0, 1], [0, 3], [1.2, 0], [-1.2, 0]] as const

/** Parallel rays, because the Sun is about 390 times farther away than the Moon. */
export function Sunlight() {
  const color = useMemo(() => token('solar'), [])
  const points = useMemo(
    () =>
      RAYS.flatMap(([y, z]) =>
        [
          [[6.4, y, z], [5.2, y, z]],
          ...[[0, 1], [0, -1], [1, 0], [-1, 0]].map(([up, across]) => [
            [5.2, y, z],
            [5.2 + BARB * 1.6, y + up! * BARB, z + across! * BARB],
          ]),
        ].flat() as [number, number, number][],
      ),
    [],
  )
  return <Line points={points} segments color={color} lineWidth={1.5} opacity={0.9} {...LINE} fog={false} />
}

const SUN_KM = 695_700
const AU_KM = 149_597_871
/** The umbra narrows and the penumbra widens by these shares of the distance. */
const UMBRA_SLOPE = -(SUN_KM - EARTH_KM) / AU_KM
const PENUMBRA_SLOPE = (SUN_KM + EARTH_KM) / AU_KM
const SHADOW_LENGTH = 5.6

/** A shadow at its true width, fading out beyond the orbit. */
function buildShadow(slope: number): BufferGeometry {
  const radius = EARTH_KM * UNITS_PER_KM
  const geometry = new CylinderGeometry(radius + slope * SHADOW_LENGTH, radius, SHADOW_LENGTH, 32, 24, true)
  // From the centre of the Earth away from the Sun.
  geometry.translate(0, SHADOW_LENGTH / 2, 0).rotateZ(Math.PI / 2)
  const position = geometry.getAttribute('position')
  const alpha = Array.from({ length: position.count }, (_, i) => {
    const left = Math.min((SHADOW_LENGTH + position.getX(i)) / 1.6, 1)
    return [1, 1, 1, left]
  })
  return geometry.setAttribute('color', new Float32BufferAttribute(alpha.flat(), 4))
}

/**
 * The Earth's two shadows. They keep their true width beside bodies drawn ten times too large: a shadow
 * enlarged as much would swallow the Moon at full moons that have no eclipse.
 */
export function EarthShadow() {
  const colors = useMemo(() => ({ umbra: token('umbra'), penumbra: token('penumbra') }), [])
  const [umbra, penumbra] = useMemo(() => [buildShadow(UMBRA_SLOPE), buildShadow(PENUMBRA_SLOPE)], [])
  useEffect(() => () => [umbra, penumbra].forEach((geometry) => geometry.dispose()), [umbra, penumbra])
  const material = { vertexColors: true, transparent: true, depthWrite: false, toneMapped: false }
  return (
    <>
      <mesh geometry={penumbra}>
        <meshBasicMaterial color={colors.penumbra} opacity={0.28} {...material} />
      </mesh>
      <mesh geometry={umbra} renderOrder={1}>
        <meshBasicMaterial color={colors.umbra} opacity={0.4} {...material} />
      </mesh>
    </>
  )
}

/** Points over which each end of the path fades. The ends do not meet, because the orbit itself shifts. */
const END_POINTS = 14

/** The Moon's path, with the surface between it and the reference plane, and the line to each node. */
export function OrbitPath({ orbit }: { orbit: OrbitGeometry }) {
  const palette = useMemo(
    () => ({ north: token('highlight'), south: token('secondary'), background: token('background'), node: token('primary') }),
    [],
  )
  const points = useMemo(() => orbit.path.map((point) => toScene(point)), [orbit])
  // The stretch north of the plane is bright, the one south of it is dim.
  const colors = useMemo(
    () =>
      points.map(({ y }, i) => {
        const left = Math.min(i, points.length - 1 - i, END_POINTS) / END_POINTS
        return palette.background.clone().lerp(y >= 0 ? palette.north : palette.south, 0.15 + 0.85 * left)
      }),
    [points, palette],
  )
  const height = useMemo(() => {
    const geometry = new BufferGeometry()
    const corners = points.flatMap(({ x, y, z }) => [x, y, z, x, 0, z])
    geometry.setAttribute('position', new Float32BufferAttribute(corners, 3))
    geometry.setIndex(points.slice(1).flatMap((_, i) => [2 * i, 2 * i + 1, 2 * i + 2, 2 * i + 1, 2 * i + 3, 2 * i + 2]))
    return geometry
  }, [points])
  const nodes = useMemo(() => {
    const [ascending, descending] = [toScene(orbit.ascending), toScene(orbit.descending)]
    return [ascending, onPlane(0, 0), onPlane(0, 0), descending]
  }, [orbit])
  useEffect(() => () => height.dispose(), [height])
  return (
    <>
      <mesh geometry={height} renderOrder={-1}>
        <meshBasicMaterial color={palette.node} transparent opacity={0.07} depthWrite={false} side={2} toneMapped={false} />
      </mesh>
      <Line points={points} vertexColors={colors} lineWidth={2} {...LINE} />
      <Line points={nodes} segments color={palette.node} lineWidth={1} opacity={0.7} dashed dashSize={0.1} gapSize={0.08} {...LINE} />
    </>
  )
}
