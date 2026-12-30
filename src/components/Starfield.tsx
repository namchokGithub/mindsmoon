import { useEffect, useMemo, useRef, useState } from 'react'

/** Small seeded generator, so the sky stays the same between visits and resizes. */
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

interface Star {
  /** Shares of the width and height. */
  readonly x: number
  readonly y: number
  readonly radius: number
  readonly alpha: number
  readonly brightness: number
}

interface Size {
  readonly width: number
  readonly height: number
}

function createStars({ width, height }: Size): Star[] {
  const random = createRandom(1998)
  return Array.from({ length: (width * height) / 1100 }, (_, i) => {
    const x = random()
    // Half the stars gather along a diagonal, a faint hint of the Milky Way.
    const inBand = i % 2 === 0
    const spread = (random() + random() + random() - 1.5) * 0.35
    const y = inBand ? 0.95 - x * 0.8 + spread : random()
    // Many faint stars and few bright ones, as in the real sky.
    const brightness = random() ** 6
    return { x, y, radius: 0.35 + brightness * 0.75, alpha: (inBand ? 0.14 : 0.2) + brightness * 0.6, brightness }
  })
}

function drawStars(canvas: HTMLCanvasElement, { width, height }: Size, stars: readonly Star[]): void {
  const context = canvas.getContext('2d')
  if (!context) return
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = width * ratio
  canvas.height = height * ratio
  context.scale(ratio, ratio)
  context.fillStyle = getComputedStyle(canvas).color
  for (const { x, y, radius, alpha } of stars) {
    context.globalAlpha = alpha
    context.beginPath()
    context.arc(x * width, y * height, radius, 0, Math.PI * 2)
    context.fill()
  }
}

/** Stars brighter than this twinkle, about one in seventeen. */
const TWINKLING = 0.7
/**
 * Seconds that each group of stars takes to fade, uneven so that no two keep time. Groups, because the
 * graphics card fades a few layers for free, while an animation per star kept the main thread 10% busy.
 */
const PERIODS = [2.9, 3.7, 4.3, 5.3, 6.1, 7.1]

/** Most stars are one still drawing. The bright ones are elements, so that CSS can fade them without a redraw. */
export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)
  const [size, setSize] = useState<Size>({ width: 0, height: 0 })
  const stars = useMemo(() => createStars(size), [size])

  useEffect(() => {
    const canvas = ref.current!
    const observer = new ResizeObserver(() => setSize({ width: canvas.clientWidth, height: canvas.clientHeight }))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])
  useEffect(() => {
    drawStars(ref.current!, size, stars.filter(({ brightness }) => brightness <= TWINKLING))
  }, [size, stars])

  const bright = stars.filter(({ brightness }) => brightness > TWINKLING)
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 overflow-hidden text-primary">
      <canvas ref={ref} className="size-full" />
      {PERIODS.map((seconds, group) => (
        <div
          key={seconds}
          // Starts each group at another point of its cycle, there and back.
          style={{ animationDuration: `${seconds}s`, animationDelay: `${-((group * 0.37) % 1) * 2 * seconds}s` }}
          className="twinkle absolute inset-0"
        >
          {bright
            .filter((_, i) => i % PERIODS.length === group)
            .map(({ x, y, radius, alpha }) => (
              <span
                key={x}
                style={{ left: `${x * 100}%`, top: `${y * 100}%`, width: radius * 2, opacity: alpha }}
                className="absolute aspect-square -translate-1/2 rounded-full bg-current"
              />
            ))}
        </div>
      ))}
    </div>
  )
}
