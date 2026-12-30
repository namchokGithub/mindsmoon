import { useEffect, useImperativeHandle, useMemo, useRef, type Ref, type RefObject } from 'react'
import type { SurfaceView } from '../modes'
import { SURFACE_FEATURES, type SurfaceFeature } from '../surface/features'
import type { Stage } from '../viewer/CameraRig'
import type { Projection } from '../viewer/Moon'
import { toSurfaceVector } from '../viewer/view-frame'
import { FeatureMark } from './FeatureMark'

export interface MarkerLayer {
  /** Moves every marker onto the surface as it was just drawn. */
  place: (project: Projection) => void
}

/** Larger features keep their label where two would overlap. */
const weight = (feature: SurfaceFeature) => (feature.kind === 'landing' ? 100 : feature.diameterKm)
const ORDERED = [...SURFACE_FEATURES].sort((a, b) => weight(b) - weight(a))

/** Hides markers just before they reach the edge of the disc, where they would pile up. */
const LIMB = 0.08
const LABEL_HEIGHT = 16
const LABEL_OFFSET = 9

interface SurfaceMarkersProps {
  ref: Ref<MarkerLayer>
  /** The latest drawing. */
  projection: RefObject<Projection | null>
  view: SurfaceView
  /** Where this layer lies on the canvas. */
  stage: Stage
  canvas: HTMLElement
  onSelect: (feature: SurfaceFeature) => void
}

/**
 * Markers over the 3D Moon. They sit in the disc that takes its input, and move without rendering
 * React. The picker in the panel offers the same features to keyboards and screen readers.
 */
export default function SurfaceMarkers({ ref, projection, view, stage, canvas, onSelect }: SurfaceMarkersProps) {
  const chosen = view.choice?.feature.name
  const layer = useRef<HTMLDivElement>(null)
  const shown = useMemo(() => {
    const visible = ORDERED.filter(({ kind, name }) => view.kinds.includes(kind) || name === chosen)
    // The chosen feature comes first, so its label always wins.
    return visible.sort((a, b) => Number(b.name === chosen) - Number(a.name === chosen))
  }, [view.kinds, chosen])
  const points = useMemo(() => shown.map(toSurfaceVector), [shown])
  const widths = useRef<number[]>([])

  const place = (project: Projection) => {
    const { clientWidth: width, clientHeight: height } = canvas
    const left = stage.centerX - stage.diameter / 2
    const top = stage.centerY - stage.diameter / 2
    const taken: { start: number; end: number; y: number }[] = []
    const elements = layer.current!.children as HTMLCollectionOf<HTMLElement>
    points.forEach((point, i) => {
      const element = elements[i]!
      const { x, y, facing } = project(point)
      const [px, py] = [x * width, y * height]
      const hidden = facing < LIMB || px < 0 || px > width || py < 0 || py > height
      element.style.visibility = hidden ? 'hidden' : ''
      if (hidden) return
      element.style.transform = `translate(${px - left}px, ${py - top}px)`
      const labelWidth = widths.current[i] ?? 0
      // A label that would leave the canvas goes to the left of its marker.
      const flipped = px + LABEL_OFFSET + labelWidth > width
      const start = flipped ? px - LABEL_OFFSET - labelWidth : px - LABEL_OFFSET
      const end = start + labelWidth + 2 * LABEL_OFFSET
      const free =
        view.labels &&
        taken.every((label) => Math.abs(label.y - py) >= LABEL_HEIGHT || start >= label.end || end <= label.start)
      if (free) taken.push({ start, end, y: py })
      element.toggleAttribute('data-flipped', flipped)
      element.toggleAttribute('data-labelled', free || shown[i]!.name === chosen)
    })
  }
  useImperativeHandle(ref, () => ({ place }))

  useEffect(() => {
    const elements = [...layer.current!.children] as HTMLElement[]
    widths.current = elements.map((element) => (element.lastElementChild as HTMLElement).offsetWidth)
    // Nothing redraws when only the choice of markers changes.
    if (projection.current) place(projection.current)
  }, [shown, view.labels])

  useEffect(() => {
    // The camera controls would capture the pointer and swallow the click. React listens too late.
    const keepClick = (event: PointerEvent) => {
      if ((event.target as Element).closest('button')) event.stopPropagation()
    }
    const element = layer.current!
    element.addEventListener('pointerdown', keepClick)
    return () => element.removeEventListener('pointerdown', keepClick)
  }, [])

  return (
    <div ref={layer} aria-hidden="true" className="pointer-events-none relative size-0">
      {shown.map((feature) => {
        const { name, kind } = feature
        return (
          <button
            key={name}
            type="button"
            tabIndex={-1}
            onClick={() => onSelect(feature)}
            style={{ visibility: 'hidden' }}
            className="group pointer-events-auto absolute -top-3 -left-3 grid size-6 cursor-pointer place-items-center hover:z-1"
          >
            <FeatureMark
              kind={kind}
              className={`size-2.5 text-highlight drop-shadow-[0_0_2px_black] ${name === chosen ? 'rounded-full bg-accent outline-4 outline-accent' : ''}`}
            />
            <span className="pointer-events-none absolute left-5 rounded bg-background/70 px-1 text-xs leading-4 whitespace-nowrap text-highlight opacity-0 group-hover:opacity-100 group-data-flipped:right-5 group-data-flipped:left-auto group-data-labelled:opacity-100">
              {name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
