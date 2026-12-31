import { useFrame, useThree } from '@react-three/fiber'
import { useEffect, useLayoutEffect, useMemo, useRef } from 'react'
import { DataTexture, ShaderMaterial, SRGBColorSpace, Texture, Vector3, type Camera, type Group } from 'three'
import { GLIDE_STEPS } from '../playback'
import { easeStep, MAX_FRAME_SECONDS } from './camera-moves'
import { flightStep } from './flight'
import type { MoonSurface } from './moon-textures'
import { shortTurn, turnFrame, type ViewFrame } from './view-frame'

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
  uniform sampler2D nextColorMap;
  uniform sampler2D nextNormalMap;
  uniform float blend;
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
    vec3 slope = mix(texture2D(normalMap, vUv).xyz, texture2D(nextNormalMap, vUv).xyz, blend) * 2.0 - 1.0;
    vec3 normal = normalize(east * slope.x * RELIEF + north * slope.y * RELIEF + smoothNormal * slope.z);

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

    vec3 albedo = mix(texture2D(colorMap, vUv).rgb, texture2D(nextColorMap, vUv).rgb, blend);
    gl_FragColor = vec4(albedo * (sunlight + earthshine + STARLIGHT), 1.0);
    #include <colorspace_fragment>
  }
`

/** Higher is faster. About a second to settle. */
const TURN_RATE = 5
const SETTLED = 1e-4
const BLEND_SECONDS = 0.8
const LINE_OF_SIGHT = new Vector3(0, 0, 1)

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
  /** The best pictures so far. Better ones blend in. */
  surface: MoonSurface
  frame: ViewFrame
  animate: boolean
  /** Reach each new frame at a steady pace over this time, for playback. Zero eases into it. */
  glideSeconds: number
  /** Turn to a new frame along with the flight of the camera. Zero while there is none. */
  flightSeconds: number
  /** Lights the side in view, wherever the camera is, instead of the side facing the Sun. */
  evenLight: boolean
  /** Called once, when the first picture is on the canvas. */
  onReady: () => void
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

/** The pictures of one level of detail on the graphics card. */
interface Layer {
  readonly color: Texture
  readonly normal: Texture
}

function createLayer({ color, normal }: MoonSurface, anisotropy: number): Layer {
  const layer = {
    color: new Texture(color),
    // Without a normal map the surface is smooth.
    normal: normal ? new Texture(normal) : new DataTexture(new Uint8Array([128, 128, 255, 255]), 1, 1),
  }
  layer.color.colorSpace = SRGBColorSpace
  for (const texture of [layer.color, layer.normal]) {
    texture.anisotropy = Math.min(anisotropy, 8)
    texture.needsUpdate = true
  }
  return layer
}

function disposeLayer(layer: Layer | null) {
  layer?.color.dispose()
  layer?.normal.dispose()
}

export function Moon({ surface, frame, animate, glideSeconds, flightSeconds, evenLight, onReady, onDrawn }: MoonProps) {
  const picture = useRef<Group>(null)
  const group = useRef<Group>(null)
  const shown = useRef(frame)
  /** Share of the even light, 0 to 1. */
  const evenness = useRef(evenLight ? 1 : 0)
  const ready = useRef(false)
  const invalidate = useThree((state) => state.invalidate)
  const anisotropy = useThree((state) => state.gl.capabilities.getMaxAnisotropy())

  const material = useMemo(
    () =>
      new ShaderMaterial({
        vertexShader,
        fragmentShader,
        uniforms: {
          colorMap: { value: null },
          normalMap: { value: null },
          nextColorMap: { value: null },
          nextNormalMap: { value: null },
          blend: { value: 0 },
          sunDirection: { value: new Vector3() },
        },
      }),
    [],
  )
  /** What is on screen, and what blends in over it. A surface that comes during a blend waits its turn. */
  const layers = useRef<{ shown: Layer | null; next: Layer | null; waiting: MoonSurface | null }>({
    shown: null,
    next: null,
    waiting: null,
  })
  useEffect(() => {
    layers.current.waiting = surface
    invalidate()
  }, [surface, invalidate])
  useEffect(
    () => () => {
      disposeLayer(layers.current.shown)
      disposeLayer(layers.current.next)
      layers.current = { shown: null, next: null, waiting: null }
      material.dispose()
    },
    [material],
  )

  /** Moves the blend on, and says whether it needs another frame. */
  const blendLayers = (seconds: number): boolean => {
    const { uniforms } = material
    const now = layers.current
    if (now.waiting && !now.next) {
      const layer = createLayer(now.waiting, anisotropy)
      now.waiting = null
      if (now.shown) now.next = layer
      else now.shown = layer
      uniforms.blend!.value = 0
    } else if (now.next) {
      uniforms.blend!.value = animate ? Math.min(uniforms.blend!.value + seconds / BLEND_SECONDS, 1) : 1
      if (uniforms.blend!.value === 1) {
        disposeLayer(now.shown)
        now.shown = now.next
        now.next = null
        uniforms.blend!.value = 0
      }
    }
    const next = now.next ?? now.shown
    uniforms.colorMap!.value = now.shown?.color
    uniforms.normalMap!.value = now.shown?.normal
    uniforms.nextColorMap!.value = next?.color
    uniforms.nextNormalMap!.value = next?.normal
    return now.next !== null || now.waiting !== null
  }

  useEffect(() => invalidate(), [frame, evenLight, onDrawn, invalidate])

  const leftover = useRef(0)
  // Before the next frame, which would otherwise find no time left and jump to the new target.
  useLayoutEffect(() => {
    leftover.current = glideSeconds * GLIDE_STEPS
  }, [frame, glideSeconds])
  const flown = useRef(0)
  useEffect(() => {
    flown.current = 0
  }, [frame, flightSeconds])

  useFrame(({ camera }, delta) => {
    const from = shown.current
    const seconds = Math.min(delta, MAX_FRAME_SECONDS)
    let step = easeStep(animate, delta, TURN_RATE)
    if (animate && flightSeconds > 0) {
      flown.current += seconds
      step = flightStep(flown.current, seconds, flightSeconds)
    } else if (animate && glideSeconds > 0) {
      step = Math.min(seconds / Math.max(leftover.current, seconds), 1)
      leftover.current -= seconds
    }
    const sunTurn = shortTurn(from.sunAzimuth, frame.sunAzimuth)
    const rollTurn = shortTurn(from.roll, frame.roll)
    const settled =
      step === 1 ||
      [sunTurn, rollTurn, frame.yaw - from.yaw, frame.pitch - from.pitch].every((left) => Math.abs(left) < SETTLED)
    const now = settled ? frame : turnFrame(from, frame, step)
    shown.current = now
    group.current!.rotation.set(now.pitch, now.yaw, 0)
    picture.current!.rotation.z = -now.roll
    const light = (material.uniforms.sunDirection!.value as Vector3)
      .setFromSphericalCoords(1, Math.PI / 2 - now.sunElevation, now.sunAzimuth)
      .applyAxisAngle(LINE_OF_SIGHT, -now.roll)
    const left = (evenLight ? 1 : 0) - evenness.current
    evenness.current =
      Math.abs(left) < 1e-3 ? Number(evenLight) : evenness.current + left * easeStep(animate, delta, TURN_RATE)
    if (evenness.current > 0) light.lerp(lightFromCamera(camera, new Vector3()), evenness.current).normalize()

    const blending = blendLayers(seconds)
    if (!settled || evenness.current !== Number(evenLight) || blending) invalidate()
  })

  return (
    <group ref={picture}>
      <group ref={group}>
        {/* three.js puts the texture centre at +x. The near side belongs at +z. */}
        <mesh
          rotation-y={-Math.PI / 2}
          material={material}
          onAfterRender={(_renderer, _scene, camera) => {
            onDrawn?.(projection(group.current!, camera))
            if (ready.current) return
            ready.current = true
            onReady()
          }}
        >
          <sphereGeometry args={[1, 192, 96]} />
        </mesh>
      </group>
    </group>
  )
}
