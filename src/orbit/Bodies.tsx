import { Line, useTexture } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useLayoutEffect, useMemo, useRef, type ReactNode } from 'react'
import { AdditiveBlending, BackSide, FrontSide, MathUtils, Matrix4, Quaternion, SRGBColorSpace, Vector3, type Group, type Texture } from 'three'
import earthMap from '../assets/earth-2k.avif'
import moonMap from '../assets/moon-color-2k.avif'
import { getMoonPosition, type OrbitGeometry, type OrbitPoint } from '../astronomy/orbit'
import { GLIDE_STEPS } from '../playback'
import { easeStep, MAX_FRAME_SECONDS } from '../viewer/camera-moves'
import { shortTurn } from '../viewer/view-frame'
import { EARTH_RADIUS, MOON_RADIUS, token, toScene, UNITS_PER_KM } from './scale'

/** The Moon follows its path between moments this close, which the drawn path covers. Beyond, it takes the short way. */
const FOLLOW_MS = 13 * 86_400_000
const SETTLED_MS = 10_000
const SETTLED = 1e-4
const EAST = new Vector3(1, 0, 0)

const toPlace = ([x, y, z]: OrbitPoint) => ({
  angle: Math.atan2(y, x),
  radius: Math.hypot(x, y) * UNITS_PER_KM,
  height: z * UNITS_PER_KM,
})

interface BodiesProps {
  orbit: OrbitGeometry
  animate: boolean
  glideSeconds: number
  /** What keeps its place among the stars, and so turns against the Sun: the path and its marks. */
  turning: ReactNode
  /** Drawn from the Earth, one unit toward +x, and stretched to the Moon. */
  toMoon: ReactNode
  /** Drawn from the origin, one unit up, and stretched from the reference plane to the Moon. */
  toPlane: ReactNode
}

export function Bodies({ orbit, animate, glideSeconds, turning, toMoon, toPlane }: BodiesProps) {
  const moon = useRef<Group>(null)
  const earth = useRef<Group>(null)
  const sky = useRef<Group>(null)
  const reach = useRef<Group>(null)
  const drop = useRef<Group>(null)
  const invalidate = useThree((state) => state.invalidate)
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  const [earthTexture, moonTexture] = useTexture([earthMap, moonMap], (textures) => {
    for (const texture of textures as Texture[]) {
      texture.colorSpace = SRGBColorSpace
      texture.anisotropy = Math.min(anisotropy, 8)
    }
  }) as [Texture, Texture]

  const target = useMemo(() => {
    const pole = toScene(orbit.earthPole, 1)
    const greenwich = toScene(orbit.greenwich, 1)
    return {
      time: orbit.time,
      place: toPlace(orbit.moon),
      spin: new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(greenwich, pole, greenwich.clone().cross(pole))),
    }
  }, [orbit])
  const shown = useRef({ time: target.time, place: { ...target.place }, spin: target.spin.clone() })
  const leftover = useRef(0)
  // Before the next frame, which would otherwise find no time left and jump to the new target.
  useLayoutEffect(() => {
    leftover.current = glideSeconds * GLIDE_STEPS
    invalidate()
  }, [target, glideSeconds, invalidate])

  useFrame((_, delta) => {
    const now = shown.current
    const seconds = Math.min(delta, MAX_FRAME_SECONDS)
    let step = easeStep(animate, delta, 5)
    if (animate && glideSeconds > 0) {
      step = Math.min(seconds / Math.max(leftover.current, seconds), 1)
      leftover.current -= seconds
    }
    const follows = Math.abs(target.time - now.time) <= FOLLOW_MS
    const turn = shortTurn(now.place.angle, target.place.angle)
    const near = follows
      ? Math.abs(target.time - now.time) < SETTLED_MS
      : Math.abs(turn) < SETTLED && Math.abs(target.place.radius - now.place.radius) < SETTLED
    const settled = step === 1 || (near && now.spin.angleTo(target.spin) < 1e-3)

    let swing = 0
    if (settled) {
      now.time = target.time
      now.place = { ...target.place }
    } else if (follows) {
      now.time += (target.time - now.time) * step
      const { moon: position, sunLongitude } = getMoonPosition(new Date(now.time))
      now.place = toPlace(position)
      swing = shortTurn(0, MathUtils.degToRad(orbit.sunLongitude - sunLongitude))
    } else {
      now.place.angle += turn * step
      now.place.radius = MathUtils.lerp(now.place.radius, target.place.radius, step)
      now.place.height = MathUtils.lerp(now.place.height, target.place.height, step)
    }
    now.spin.slerp(target.spin, settled ? 1 : step)

    const { angle, radius, height } = now.place
    const position = moon.current!.position.set(Math.cos(angle) * radius, height, -Math.sin(angle) * radius)
    // The near side, which three.js draws at +x, always faces the Earth.
    moon.current!.rotation.y = angle + Math.PI
    earth.current!.quaternion.copy(now.spin)
    sky.current!.rotation.y = swing
    reach.current!.scale.setX(position.length())
    reach.current!.quaternion.setFromUnitVectors(EAST, position.clone().normalize())
    drop.current!.position.set(position.x, 0, position.z)
    drop.current!.scale.setY(Math.abs(height) < 1e-3 ? 1e-3 : height)
    if (!settled) invalidate()
  })

  return (
    <>
      <group ref={earth}>
        <mesh>
          <sphereGeometry args={[EARTH_RADIUS, 96, 48]} />
          <meshLambertMaterial map={earthTexture} fog={false} />
        </mesh>
      </group>
      <Atmosphere />
      <group ref={moon} name="Moon">
        <mesh>
          <sphereGeometry args={[MOON_RADIUS, 48, 24]} />
          <meshLambertMaterial map={moonTexture} fog={false} />
        </mesh>
      </group>
      <group ref={sky}>{turning}</group>
      <group ref={reach}>{toMoon}</group>
      <group ref={drop}>{toPlane}</group>
    </>
  )
}

const HALO = 1.07
/** How squarely the halo faces the camera where the edge of the Earth covers it. */
const HALO_FACING = Math.sqrt(1 - 1 / HALO ** 2)

const vertexShader = /* glsl */ `
  varying vec3 vNormal;
  varying vec3 vToCamera;
  void main() {
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = normalize(mat3(modelMatrix) * normal);
    vToCamera = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`
/** Sunlight comes from +x. The air glows over the lit side and a little past the edge of the night. */
const fragmentShader = /* glsl */ `
  uniform vec3 color;
  uniform float facing;
  varying vec3 vNormal;
  varying vec3 vToCamera;
  void main() {
    vec3 normal = normalize(vNormal);
    float square = abs(dot(normal, normalize(vToCamera)));
    float air = facing > 0.0 ? pow(min(square / facing, 1.0), 2.5) * 0.55 : pow(1.0 - square, 3.0) * 0.6;
    gl_FragColor = vec4(color, air * smoothstep(-0.25, 0.6, normal.x));
    #include <colorspace_fragment>
  }
`

/** The air at the edge of the Earth, as a thin line of light. An illustration, thicker than the real one. */
function Atmosphere() {
  const shells = useMemo(() => {
    const color = token('penumbra')
    return [
      { radius: EARTH_RADIUS * 1.003, side: FrontSide, uniforms: { color: { value: color }, facing: { value: 0 } } },
      { radius: EARTH_RADIUS * HALO, side: BackSide, uniforms: { color: { value: color }, facing: { value: HALO_FACING } } },
    ]
  }, [])
  return shells.map(({ radius, side, uniforms }) => (
    <mesh key={radius}>
      <sphereGeometry args={[radius, 96, 48]} />
      <shaderMaterial
        args={[{ uniforms, vertexShader, fragmentShader }]}
        side={side}
        transparent
        depthWrite={false}
        blending={AdditiveBlending}
      />
    </mesh>
  ))
}

const LINE = { transparent: true, toneMapped: false } as const

export function DistanceLine() {
  const color = useMemo(() => token('primary'), [])
  return <Line points={[[0, 0, 0], [1, 0, 0]]} color={color} lineWidth={1} opacity={0.6} {...LINE} />
}

/** How far the Moon stands from the reference plane. */
export function HeightLine() {
  const color = useMemo(() => token('primary'), [])
  return (
    <>
      <Line points={[[0, 0, 0], [0, 1, 0]]} color={color} lineWidth={1} opacity={0.6} {...LINE} />
      <mesh rotation-x={-Math.PI / 2}>
        <circleGeometry args={[0.035, 20]} />
        <meshBasicMaterial color={color} transparent opacity={0.8} side={2} toneMapped={false} />
      </mesh>
    </>
  )
}
