import { useEffect, useRef } from 'react'
import { drawDisc } from '../moon-disc'
import type { Stage } from '../viewer/CameraRig'
import { flightStep } from '../viewer/flight'
import type { Preview } from '../viewer/moon-textures'
import { turnFrame, type ViewFrame } from '../viewer/view-frame'

/** Small, because it is redrawn during playback and the surface it shows is coarser than this. */
const PIXELS = 384
/** Pushes the soft outer edge of the drawing past the round clip. */
const SPREAD = PIXELS / (PIXELS - 5)
/** Light from the upper left, like the even light of the 3D Moon. */
const EVEN_LIGHT = { sunAzimuth: -0.2, sunElevation: 0.15 }

interface MoonPlaceholderProps {
  stage: Stage
  frame: ViewFrame
  evenLight: boolean
  preview: Preview | null
  /** The 3D Moon is on top, so this one can go. */
  covered: boolean
  loading: boolean
  progress: number | null
  /** Move and turn to a new stage and frame over this time, like the 3D Moon. Zero jumps. */
  flightSeconds: number
}

/**
 * The Moon until the 3D one takes its place, or for good in simple mode. The dark disc and the ring
 * repeat the ones in index.html. The same surface and light as in 3D make the change hard to see.
 */
export function MoonPlaceholder({ stage, frame, evenLight, preview, covered, loading, progress, flightSeconds }: MoonPlaceholderProps) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const shown = useRef(frame)
  useEffect(() => {
    if (!preview || covered) return
    const context = canvas.current!.getContext('2d')!
    const image = context.createImageData(PIXELS, PIXELS)
    const draw = (next: ViewFrame) => {
      shown.current = next
      drawDisc(image.data, PIXELS, preview.map, evenLight ? { ...next, ...EVEN_LIGHT } : next)
      context.putImageData(image, 0, 0)
    }
    if (flightSeconds === 0) {
      draw(frame)
      return
    }
    const start = performance.now()
    let last = start
    let request = requestAnimationFrame(function fly(now) {
      const step = flightStep((now - start) / 1000, (now - last) / 1000, flightSeconds)
      last = now
      draw(turnFrame(shown.current, frame, step))
      if (step < 1) request = requestAnimationFrame(fly)
    })
    return () => cancelAnimationFrame(request)
  }, [preview, covered, frame, evenLight, flightSeconds])

  return (
    <div
      aria-hidden="true"
      style={{ left: stage.centerX, top: stage.centerY, width: stage.diameter, transitionDuration: `${flightSeconds}s` }}
      className="absolute aspect-square -translate-1/2 transition-[left,top,width] ease-[cubic-bezier(0.65,0,0.35,1)]"
    >
      {/* Leaves only once the 3D Moon above has faded in. */}
      <div className={`size-full ${covered ? 'invisible transition-[visibility] delay-700 motion-reduce:delay-0' : ''}`}>
        <div ref={keepPageTime} className="appear-late absolute inset-0">
          <div
            className={`size-full rounded-full bg-surface transition-opacity duration-900 motion-reduce:transition-none ${preview ? 'opacity-0' : ''}`}
          />
        </div>
        {preview && (
          <div className="light-up absolute inset-0 overflow-hidden rounded-full">
            <canvas ref={canvas} width={PIXELS} height={PIXELS} style={{ scale: SPREAD }} className="size-full" />
          </div>
        )}
      </div>
      <LoadingRing visible={loading} progress={progress} />
    </div>
  )
}

/** Counts from the opening of the page, so the ring carries on where the one in index.html was. */
function keepPageTime(element: HTMLElement | null) {
  for (const animation of element?.getAnimations({ subtree: true }) ?? []) animation.startTime = 0
}

/** A satellite circles while something loads. The ring behind it fills only with bytes that arrived. */
function LoadingRing({ visible, progress }: { visible: boolean; progress: number | null }) {
  return (
    <div
      className={`absolute -inset-[4%] transition-[opacity,visibility] duration-700 motion-reduce:transition-none ${visible ? '' : 'invisible opacity-0'}`}
    >
      <div ref={keepPageTime} className="appear-late size-full">
        <svg viewBox="-50 -50 100 100" className="size-full -rotate-90 fill-none">
          <circle r="49.500" className="stroke-border" vectorEffect="non-scaling-stroke" />
          <circle
            r="49.500"
            pathLength="1"
            strokeDasharray={`${progress ?? 0} 2`}
            strokeWidth="0.3"
            className={`stroke-primary transition-[stroke-dasharray] duration-300 motion-reduce:transition-none ${progress ? '' : 'opacity-0'}`}
          />
        </svg>
        {/* A line and not a square, whose corners would reach outside the ring and make the page scroll. */}
        <div className="orbit absolute inset-y-0 left-1/2 w-0">
          <span className="absolute top-[0.5%] left-0 size-1.5 -translate-1/2 rounded-full bg-highlight" />
        </div>
      </div>
    </div>
  )
}
