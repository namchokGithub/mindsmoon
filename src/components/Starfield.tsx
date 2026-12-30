import { useEffect, useRef } from 'react'

/** Small seeded generator, so the sky stays the same between visits and resizes. */
function createRandom(seed: number): () => number {
  let state = seed
  return () => {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 2 ** 32
  }
}

function drawStars(canvas: HTMLCanvasElement): void {
  const context = canvas.getContext('2d')
  if (!context) return
  const { clientWidth: width, clientHeight: height } = canvas
  const ratio = Math.min(window.devicePixelRatio, 2)
  canvas.width = width * ratio
  canvas.height = height * ratio
  context.scale(ratio, ratio)
  context.fillStyle = getComputedStyle(canvas).color

  const random = createRandom(1998)
  const count = (width * height) / 1100
  for (let i = 0; i < count; i++) {
    const x = random()
    // Half the stars gather along a diagonal, a faint hint of the Milky Way.
    const inBand = i % 2 === 0
    const spread = (random() + random() + random() - 1.5) * 0.35
    const y = inBand ? 0.95 - x * 0.8 + spread : random()
    // Many faint stars and few bright ones, as in the real sky.
    const brightness = random() ** 6
    context.globalAlpha = (inBand ? 0.14 : 0.2) + brightness * 0.6
    context.beginPath()
    context.arc(x * width, y * height, 0.35 + brightness * 0.75, 0, Math.PI * 2)
    context.fill()
  }
}

export function Starfield() {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current!
    const observer = new ResizeObserver(() => drawStars(canvas))
    observer.observe(canvas)
    return () => observer.disconnect()
  }, [])

  return <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 -z-10 size-full text-primary" />
}
