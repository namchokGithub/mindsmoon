import { useEffect, useEffectEvent, useImperativeHandle, useMemo, useRef, type Ref, type RefObject } from 'react'
import type { SurfaceView } from '../modes'
import { SURFACE_FEATURES, type SurfaceFeature } from '../surface/features'
import { placeLabels, type LabelSide } from '../surface/label-layout'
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
/** A disc smaller than this has room for a label each so many pixels of its width. A larger one shows all that fit. */
const ROOMY_DISC = 420
const PIXELS_PER_LABEL = 36
/** How near a tap has to come to a marker, and how far a finger may slip in it. */
const TAP_REACH = 22
const TAP_SLIP = 8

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
  const sides = useRef<(LabelSide | null)[]>([])
  /** The room of the stage on the canvas. Labels stay out of the controls and panels around it. */
  const room = useRef({ left: 0, right: 0, top: 0, bottom: 0 })

  const place = (project: Projection) => {
    const { clientWidth: width, clientHeight: height } = canvas
    const left = stage.centerX - stage.diameter / 2
    const top = stage.centerY - stage.diameter / 2
    const elements = layer.current!.children as HTMLCollectionOf<HTMLElement>
    const visible: { index: number; x: number; y: number }[] = []
    points.forEach((point, index) => {
      const element = elements[index]!
      const { x, y, facing } = project(point)
      const [px, py] = [x * width, y * height]
      const hidden = facing < LIMB || px < 0 || px > width || py < 0 || py > height
      element.style.visibility = hidden ? 'hidden' : ''
      if (hidden) return
      element.style.transform = `translate(${px - left}px, ${py - top}px)`
      visible.push({ index, x: px, y: py })
    })
    const requests = visible.map(({ index, x, y }) => ({
      x,
      y,
      width: widths.current[index] ?? 0,
      side: sides.current[index] ?? null,
    }))
    const limit = stage.diameter < ROOMY_DISC ? Math.round(stage.diameter / PIXELS_PER_LABEL) : Infinity
    // The chosen feature keeps its label even with all the others off.
    const placed = placeLabels(requests, room.current, view.labels ? limit : chosen ? 1 : 0)
    visible.forEach(({ index }, i) => {
      const isChosen = shown[index]!.name === chosen
      const side = placed[i] ?? null
      const labelled = isChosen || (side !== null && view.labels)
      sides.current[index] = side
      elements[index]!.dataset.side = side ?? 'right'
      elements[index]!.toggleAttribute('data-labelled', labelled)
    })
  }
  useImperativeHandle(ref, () => ({ place }))

  useEffect(() => {
    const stageBox = layer.current!.parentElement!.parentElement!.getBoundingClientRect()
    const { left, top } = canvas.getBoundingClientRect()
    room.current = {
      left: stageBox.left - left,
      right: stageBox.right - left,
      top: stageBox.top - top,
      bottom: stageBox.bottom - top,
    }
    sides.current = []
    const elements = [...layer.current!.children] as HTMLElement[]
    widths.current = elements.map((element) => (element.lastElementChild as HTMLElement).offsetWidth)
    // Nothing redraws when only the choice of markers changes.
    if (projection.current) place(projection.current)
  }, [shown, view.labels, stage, canvas])

  useEffect(() => {
    // The camera controls would capture the pointer and swallow the click. React listens too late.
    const keepClick = (event: PointerEvent) => {
      if ((event.target as Element).closest('button')) event.stopPropagation()
    }
    const element = layer.current!
    element.addEventListener('pointerdown', keepClick)
    return () => element.removeEventListener('pointerdown', keepClick)
  }, [])

  // Markers are too small for a finger, and larger ones would leave nothing of the Moon to turn it by.
  // So a finger goes through them, and a tap takes the nearest.
  const select = useEffectEvent(onSelect)
  useEffect(() => {
    const disc = layer.current!.parentElement!
    let start: { id: number; x: number; y: number } | null = null
    const onDown = (event: PointerEvent) => {
      start = event.pointerType === 'touch' && event.isPrimary ? { id: event.pointerId, x: event.clientX, y: event.clientY } : null
    }
    const onUp = (event: PointerEvent) => {
      if (start?.id !== event.pointerId) return
      const slip = Math.hypot(event.clientX - start.x, event.clientY - start.y)
      start = null
      if (slip > TAP_SLIP) return
      const reach = [...layer.current!.children].map((marker) => {
        if ((marker as HTMLElement).style.visibility === 'hidden') return Infinity
        const { left, top, width, height } = marker.getBoundingClientRect()
        return Math.hypot(left + width / 2 - event.clientX, top + height / 2 - event.clientY)
      })
      const nearest = Math.min(...reach)
      if (nearest <= TAP_REACH) select(shown[reach.indexOf(nearest)]!)
    }
    disc.addEventListener('pointerdown', onDown)
    disc.addEventListener('pointerup', onUp)
    return () => {
      disc.removeEventListener('pointerdown', onDown)
      disc.removeEventListener('pointerup', onUp)
    }
  }, [shown])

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
            className="group pointer-events-auto pointer-coarse:pointer-events-none data-labelled:z-1 absolute -top-3 -left-3 grid size-6 cursor-pointer place-items-center hover:z-1"
          >
            <FeatureMark
              kind={kind}
              className={`size-2.5 text-highlight drop-shadow-[0_0_2px_black] ${name === chosen ? 'rounded-full bg-accent outline-4 outline-accent' : ''}`}
            />
            <span className="pointer-events-none absolute rounded bg-background/70 px-1 text-xs leading-4 whitespace-nowrap text-highlight opacity-0 group-hover:opacity-100 group-data-labelled:opacity-100 group-data-[side=above]:bottom-5 group-data-[side=above]:left-1/2 group-data-[side=above]:-translate-x-1/2 group-data-[side=below]:top-5 group-data-[side=below]:left-1/2 group-data-[side=below]:-translate-x-1/2 group-data-[side=left]:right-5 group-data-[side=right]:left-5">
              {name}
            </span>
          </button>
        )
      })}
    </div>
  )
}
