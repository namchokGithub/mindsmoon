import { useThree } from '@react-three/fiber'
import { useEffect, type RefObject } from 'react'
import { MathUtils, Vector3, type PerspectiveCamera } from 'three'
import type { OrbitGeometry } from '../astronomy/orbit'
import { formatDistance } from '../format'
import type { OrbitLayer } from '../modes'
import type { LayerShares } from './Layer'
import { GRID_RINGS } from './reference'
import { EARTH_RADIUS, MOON_RADIUS } from './scale'

type Glyph = 'ring' | 'ascending' | 'descending' | 'dot'

interface LabelSpec {
  /** The name of the object in the scene that the label follows. */
  readonly anchor: string
  /** The layer that it belongs to. Without one it always shows. */
  readonly layer?: OrbitLayer
  readonly glyph?: Glyph
  /** Radius of what it names, in scene units. The leader line starts outside it. */
  readonly radius?: number
  /** Sits on its place without a leader line, as the figures of the grid do. */
  readonly plain?: boolean
  readonly className: string
}

/** The angles of the grid that get a figure: new moon, first quarter, full moon and last quarter. */
export const GRID_ANGLES = [0, 90, 180, 270] as const
export const LABELLED_RINGS = GRID_RINGS.filter((radius) => radius % 2 === 0)

/** The most important first, because a label gives way to those before it. */
const LABELS: readonly LabelSpec[] = [
  { anchor: 'Moon', glyph: 'ring', radius: MOON_RADIUS, className: 'fill-highlight font-medium' },
  { anchor: 'Earth', radius: EARTH_RADIUS, className: 'fill-highlight font-medium' },
  { anchor: 'Ascending node', layer: 'path', glyph: 'ascending', className: 'fill-primary' },
  { anchor: 'Descending node', layer: 'path', glyph: 'descending', className: 'fill-primary' },
  { anchor: 'Sunlight', layer: 'sunlight', plain: true, className: 'fill-solar' },
  { anchor: 'Distance', layer: 'distance', className: 'fill-primary' },
  { anchor: 'Nearest', layer: 'distance', glyph: 'dot', className: 'fill-primary' },
  { anchor: 'Farthest', layer: 'distance', glyph: 'dot', className: 'fill-primary' },
  { anchor: 'Earth’s shadow', layer: 'shadow', className: 'fill-penumbra' },
  { anchor: 'Ecliptic plane', layer: 'plane', className: 'fill-secondary' },
  ...GRID_ANGLES.map((angle) => ({ anchor: `${angle}°`, layer: 'grid' as const, plain: true, className: 'fill-secondary' })),
  ...LABELLED_RINGS.map((radius) => ({
    anchor: `${radius}00,000 km`,
    layer: 'grid' as const,
    plain: true,
    className: 'fill-secondary',
  })),
]

const GLYPHS: Record<Glyph, string> = {
  // Stretched around the body by the code below.
  ring: 'M1 0A1 1 0 1 1-1 0 1 1 0 1 1 1 0Z',
  ascending: 'M0-4.5 4 3H-4Z',
  descending: 'M0 4.5 4-3H-4Z',
  dot: 'M2.5 0A2.5 2.5 0 1 1-2.5 0 2.5 2.5 0 1 1 2.5 0Z',
}

/** The labels, in the order of the list above. `LabelMover` puts them in their places. */
export function Labels({ ref, orbit }: { ref: RefObject<SVGSVGElement | null>; orbit: OrbitGeometry }) {
  const km = (point: readonly number[]) => formatDistance(Math.hypot(...point))
  const texts: Record<string, string> = {
    Distance: km(orbit.moon),
    Nearest: `Nearest, ${km(orbit.nearest)}`,
    Farthest: `Farthest, ${km(orbit.farthest)}`,
  }
  return (
    <svg ref={ref} aria-hidden="true" className="pointer-events-none absolute inset-0 size-full select-none">
      {LABELS.map(({ anchor, glyph, className }) => (
        <g key={anchor} visibility="hidden">
          <path className="fill-none stroke-secondary" strokeWidth="1" />
          {glyph ? (
            <path
              d={GLYPHS[glyph]}
              vectorEffect="non-scaling-stroke"
              strokeWidth="1.25"
              className={glyph === 'ring' ? 'fill-none stroke-primary/70' : 'fill-background stroke-highlight'}
            />
          ) : (
            <path />
          )}
          <text dy="0.35em" paintOrder="stroke" strokeWidth="4" strokeLinejoin="round" className={`stroke-background/80 text-xs ${className}`}>
            {texts[anchor] ?? anchor}
          </text>
        </g>
      ))}
    </svg>
  )
}

const LINE_HEIGHT = 16
const MARGIN = 6
/** The diagonal part of a leader line, each way, and the level part before the text. */
const LEADER = 20
const TAIL = 12
const GAP = 5
/** Under this width the figures of the grid do not fit, and only the main labels get a long leader line. */
const NARROW = 440
const MAIN_LABELS = 4
/** Sine of the height of the camera over the grid under which its figures would run into its lines. */
const LOW_VIEW = 0.2

interface Box {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}
const overlap = (a: Box, b: Box) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom

/** Where a leader line can go: up or down, then level to the left or right, near first. */
const WAYS = [1, 2.2].flatMap((reach) => [[1, -1], [-1, -1], [1, 1], [-1, 1]].map(([x, y]) => ({ x: x!, y: y!, reach })))

/** Moves the labels after each drawing. A label without a free place hides, but its mark stays. */
export function LabelMover({ layer, shares }: { layer: RefObject<SVGSVGElement | null>; shares: RefObject<LayerShares> }) {
  const scene = useThree((state) => state.scene)
  const size = useThree((state) => state.size)
  useEffect(() => {
    const world = new Vector3()
    const point = new Vector3()
    const ray = new Vector3()
    const widths = new Map<string, number>()
    /** The last way of each leader line, kept while it is short and free, so that labels do not jump about. */
    const ways = new Map<string, number>()
    document.fonts.ready.then(() => widths.clear())

    scene.onAfterRender = (_renderer, _scene, camera) => {
      const lens = size.height / 2 / Math.tan(MathUtils.degToRad((camera as PerspectiveCamera).fov / 2))
      const eye = camera.position
      const toScreen = (place: Vector3) => {
        point.copy(place).project(camera)
        return { x: ((point.x + 1) / 2) * size.width, y: ((1 - point.y) / 2) * size.height, seen: point.z <= 1 }
      }
      const showsFigures = size.width >= NARROW && Math.abs(eye.y) / eye.length() > LOW_VIEW
      const earth = toScreen(world.set(0, 0, 0))
      const earthSize = (EARTH_RADIUS * lens) / eye.length()
      const taken: Box[] = [
        { left: earth.x - earthSize, right: earth.x + earthSize, top: earth.y - earthSize, bottom: earth.y + earthSize },
      ]
      const moon = scene.getObjectByName('Moon')
      if (moon) {
        const { x, y } = toScreen(moon.getWorldPosition(world))
        const reach = (MOON_RADIUS * lens) / world.distanceTo(eye) + 4
        taken.push({ left: x - reach, right: x + reach, top: y - reach, bottom: y + reach })
      }

      // Every mark takes its place before any label does.
      const visible = LABELS.map(({ anchor, layer: owner, glyph, radius = 0 }, i) => {
        const group = layer.current?.children[i] as SVGGElement | undefined
        const object = scene.getObjectByName(anchor)
        if (!group || !object) return null
        const share = owner ? (shares.current[owner] ?? 0) : 1
        const { x, y, seen } = toScreen(object.getWorldPosition(world))
        if (share === 0 || !seen || (anchor !== 'Earth' && isBehindEarth(eye, world, ray)) || (owner === 'grid' && !showsFigures)) {
          group.setAttribute('visibility', 'hidden')
          return null
        }
        group.setAttribute('visibility', 'visible')
        group.setAttribute('opacity', String(share))
        const start = radius > 0 ? (radius * lens) / world.distanceTo(eye) + 4 : glyph ? 6 : 0
        if (glyph) {
          group.children[1]!.setAttribute('transform', `translate(${x} ${y})${glyph === 'ring' ? ` scale(${start})` : ''}`)
          if (glyph !== 'ring') taken.push({ left: x - start, right: x + start, top: y - start, bottom: y + start })
        }
        return { group, x, y, start }
      })

      LABELS.forEach(({ anchor, plain }, i) => {
        if (!visible[i]) return
        const { group, x, y, start } = visible[i]
        const [leader, , text] = group.children as unknown as [SVGPathElement, SVGPathElement, SVGTextElement]
        const content = text.textContent!
        let width = widths.get(content)
        if (width === undefined) widths.set(content, (width = text.getComputedTextLength()))
        const boxAt = (left: number, middle: number): Box => ({
          left: left - 2,
          right: left + width + 2,
          top: middle - LINE_HEIGHT / 2,
          bottom: middle + LINE_HEIGHT / 2,
        })
        const isFree = (box: Box) =>
          box.left >= MARGIN &&
          box.right <= size.width - MARGIN &&
          box.top >= MARGIN &&
          box.bottom <= size.height - MARGIN &&
          !taken.some((other) => overlap(other, box))
        const place = (box: Box, line: string) => {
          taken.push(box)
          text.setAttribute('visibility', 'inherit')
          text.setAttribute('x', String(box.left + 2))
          text.setAttribute('y', String((box.top + box.bottom) / 2))
          leader.setAttribute('d', line)
        }

        if (plain) {
          const box = boxAt(MathUtils.clamp(x - width / 2, MARGIN + 2, size.width - MARGIN - 2 - width), y)
          if (isFree(box)) place(box, '')
          else text.setAttribute('visibility', 'hidden')
          return
        }
        // Away from the Earth first, out of the middle of the drawing.
        const outward = WAYS.map((way, index) => ({
          index,
          order: way.reach * 10 - (way.x * Math.sign(x - earth.x) + way.y * Math.sign(y - earth.y)),
        })).sort((a, b) => a.order - b.order)
        const last = ways.get(anchor)
        const order = last === undefined || WAYS[last]!.reach > 1 ? outward : [{ index: last }, ...outward]
        for (const { index } of order) {
          const way = WAYS[index]!
          if (way.reach > 1 && size.width < NARROW && i >= MAIN_LABELS) continue
          const from = start * Math.SQRT1_2
          const bend = from + LEADER * way.reach
          const end = x + way.x * (bend + TAIL)
          const box = boxAt(way.x > 0 ? end + GAP : end - GAP - width, y + way.y * bend)
          if (!isFree(box)) continue
          ways.set(anchor, index)
          place(box, `M${x + way.x * from} ${y + way.y * from}L${x + way.x * bend} ${y + way.y * bend}H${end}`)
          return
        }
        text.setAttribute('visibility', 'hidden')
        leader.setAttribute('d', '')
      })
    }
    return () => {
      scene.onAfterRender = () => {}
    }
  }, [scene, size, layer, shares])
  return null
}

/** Whether the Earth, at the origin, covers a place from the camera. */
function isBehindEarth(eye: Vector3, place: Vector3, ray: Vector3): boolean {
  ray.copy(place).sub(eye)
  const length = ray.length()
  const along = -eye.dot(ray.divideScalar(length))
  return along < length && eye.lengthSq() - along * along < EARTH_RADIUS ** 2
}
