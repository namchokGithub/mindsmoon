import { useTexture } from '@react-three/drei'
import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useMemo, useRef } from 'react'
import { MathUtils, ShaderMaterial, SRGBColorSpace, Vector3, type Camera, type Group, type Texture } from 'three'
import { easeStep } from './camera-moves'
import type { ViewFrame } from './view-frame'

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vEast;
  varying vec3 vToCamera;

  void main() {
    vUv = uv;
    vec4 world = modelMatrix * vec4(position, 1.0);
    vNormal = mat3(modelMatrix) * normal;
    vEast = mat3(modelMatrix) * vec3(normal.z, 0.0, -normal.x);
    vToCamera = cameraPosition - world.xyz;
    gl_Position = projectionMatrix * viewMatrix * world;
  }
`

const fragmentShader = /* glsl */ `
  uniform sampler2D colorMap;
  uniform sampler2D normalMap;
  uniform vec3 sunDirection;

  varying vec2 vUv;
  varying vec3 vNormal;
  varying vec3 vEast;
  varying vec3 vToCamera;

  const float RELIEF = 1.4;
  const float SUNLIGHT = 1.35;
  const float EARTHSHINE = 0.022;
  const float STARLIGHT = 0.004;

  void main() {
    vec3 smoothNormal = normalize(vNormal);
    vec3 east = normalize(vEast);
    vec3 north = cross(smoothNormal, east);
    vec3 slope = texture2D(normalMap, vUv).xyz * 2.0 - 1.0;
    vec3 normal = normalize(
      east * slope.x * RELIEF + north * slope.y * RELIEF + smoothNormal * slope.z
    );

    // Lunar dust scatters light back toward its source, so a full moon looks flat instead of
    // shaded like a ball. The Lommel-Seeliger law reproduces that. A Lambert share keeps relief.
    float toSun = max(dot(normal, sunDirection), 0.0);
    float toCamera = max(dot(normal, normalize(vToCamera)), 0.0);
    float lunar = 2.0 * toSun / max(toSun + toCamera, 0.05);
    float day = smoothstep(-0.04, 0.04, dot(smoothNormal, sunDirection));
    float sunlight = SUNLIGHT * day * mix(lunar, toSun, 0.4);

    // Earth sits at +z and is brightest in the lunar sky when the Moon is new.
    float earthPhase = 0.5 - 0.5 * sunDirection.z;
    float earthshine = EARTHSHINE * earthPhase * max(normal.z, 0.0);

    vec3 albedo = texture2D(colorMap, vUv).rgb;
    gl_FragColor = vec4(albedo * (sunlight + earthshine + STARLIGHT), 1.0);
    #include <colorspace_fragment>
  }
`

/** Higher is faster. About a second to settle. */
const TURN_RATE = 5
const SETTLED = 1e-4
const MAX_FRAME_SECONDS = 1 / 30
const LINE_OF_SIGHT = new Vector3(0, 0, 1)

/** The way round from one angle to another that is at most half a turn. */
const shortTurn = (from: number, to: number) => MathUtils.euclideanModulo(to - from + Math.PI, 2 * Math.PI) - Math.PI

/** Finds where a surface vector was drawn, as shares of the canvas from its top left corner. */
export type Projection = (surface: readonly [number, number, number]) => {
  readonly x: number
  readonly y: number
  /** Cosine of the angle between the ground's normal and the camera. Negative on the hidden side. */
  readonly facing: number
}

function projection(group: Group, camera: Camera): Projection {
  return (surface) => {
    const point = new Vector3(...surface).applyMatrix4(group.matrixWorld)
    const facing = point.dot(camera.position.clone().sub(point).normalize())
    const { x, y } = point.project(camera)
    return { x: (x + 1) / 2, y: (1 - y) / 2, facing }
  }
}

interface MoonProps {
  colorUrl: string
  normalUrl: string
  frame: ViewFrame
  animate: boolean
  /** Reach each new frame at a steady pace over this time, for playback. Zero eases into it. */
  glideSeconds: number
  /** Lights the side in view, wherever the camera is, instead of the side facing the Sun. */
  evenLight: boolean
  /** Called after each drawing, so that labels can follow the surface. */
  onDrawn?: (project: Projection) => void
}

/** Light from the upper left of the view, which shows relief better than light from straight behind. */
function lightFromCamera(camera: Camera, out: Vector3): Vector3 {
  camera.updateMatrixWorld()
  const right = new Vector3().setFromMatrixColumn(camera.matrixWorld, 0)
  const up = new Vector3().setFromMatrixColumn(camera.matrixWorld, 1)
  return out.copy(camera.position).normalize().addScaledVector(right, -0.2).addScaledVector(up, 0.15).normalize()
}

export function Moon({ colorUrl, normalUrl, frame, animate, glideSeconds, evenLight, onDrawn }: MoonProps) {
  const picture = useRef<Group>(null)
  const group = useRef<Group>(null)
  const shown = useRef(frame)
  /** Share of the even light, 0 to 1. */
  const evenness = useRef(evenLight ? 1 : 0)
  const invalidate = useThree((state) => state.invalidate)
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())
  const [colorMap, normalMap] = useTexture([colorUrl, normalUrl], (textures) => {
    for (const texture of textures as Texture[]) texture.anisotropy = Math.min(anisotropy, 8)
    ;(textures as Texture[])[0]!.colorSpace = SRGBColorSpace
  }) as [Texture, Texture]

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          colorMap: { value: colorMap },
          normalMap: { value: normalMap },
          sunDirection: { value: new Vector3() },
        },
      }),
    [colorMap, normalMap],
  )
  useEffect(() => () => material.dispose(), [material])
  useEffect(() => invalidate(), [frame, evenLight, onDrawn, invalidate])

  const leftover = useRef(0)
  useEffect(() => {
    leftover.current = glideSeconds
  }, [frame, glideSeconds])

  useFrame(({ camera }, delta) => {
    const from = shown.current
    const seconds = Math.min(delta, MAX_FRAME_SECONDS)
    let step = easeStep(animate, delta, TURN_RATE)
    if (animate && glideSeconds > 0) {
      step = Math.min(seconds / Math.max(leftover.current, seconds), 1)
      leftover.current -= seconds
    }
    const sunTurn = shortTurn(from.sunAzimuth, frame.sunAzimuth)
    const rollTurn = shortTurn(from.roll, frame.roll)
    const settled =
      step === 1 ||
      [sunTurn, rollTurn, frame.yaw - from.yaw, frame.pitch - from.pitch].every((left) => Math.abs(left) < SETTLED)
    const now = settled
      ? frame
      : {
          pitch: MathUtils.lerp(from.pitch, frame.pitch, step),
          yaw: MathUtils.lerp(from.yaw, frame.yaw, step),
          sunAzimuth: from.sunAzimuth + sunTurn * step,
          sunElevation: MathUtils.lerp(from.sunElevation, frame.sunElevation, step),
          roll: from.roll + rollTurn * step,
        }
    shown.current = now
    group.current!.rotation.set(now.pitch, now.yaw, 0)
    picture.current!.rotation.z = -now.roll
    const light = (material.uniforms.sunDirection!.value as Vector3)
      .setFromSphericalCoords(1, Math.PI / 2 - now.sunElevation, now.sunAzimuth)
      .applyAxisAngle(LINE_OF_SIGHT, -now.roll)
    const left = (evenLight ? 1 : 0) - evenness.current
    evenness.current = Math.abs(left) < 1e-3 ? Number(evenLight) : evenness.current + left * easeStep(animate, delta, TURN_RATE)
    if (evenness.current > 0) light.lerp(lightFromCamera(camera, new Vector3()), evenness.current).normalize()
    if (!settled || evenness.current !== Number(evenLight)) invalidate()
  })

  return (
    <group ref={picture}>
      <group ref={group}>
        {/* three.js puts the texture centre at +x. The near side belongs at +z. */}
        <mesh
          rotation-y={-Math.PI / 2}
          material={material}
          onAfterRender={(_renderer, _scene, camera) => onDrawn?.(projection(group.current!, camera))}
        >
          <sphereGeometry args={[1, 192, 96]} />
        </mesh>
      </group>
    </group>
  )
}
