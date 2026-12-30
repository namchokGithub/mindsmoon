import { useEffect, useRef, useState } from 'react'
import { getMoonOrientation, getMoonState } from '../astronomy/moon'
import { drawDisc, loadSurface } from '../moon-disc'
import { toViewFrame } from '../viewer/view-frame'
import { MoonIcon } from './MoonIcon'

const PIXELS = 360

/** A still Moon as seen from Earth at a moment, drawn without WebGL. */
export function MoonDisc({ moment, className }: { moment: Date; className: string }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [drawn, setDrawn] = useState(false)
  const time = moment.getTime()
  useEffect(() => {
    let current = true
    loadSurface().then(
      (surface) => {
        if (!current) return
        const context = canvas.current!.getContext('2d')!
        const image = context.createImageData(PIXELS, PIXELS)
        drawDisc(image.data, PIXELS, surface, toViewFrame(getMoonOrientation(new Date(time))))
        context.putImageData(image, 0, 0)
        setDrawn(true)
      },
      // The simple drawing below stays in place.
      () => {},
    )
    return () => {
      current = false
    }
  }, [time])
  const { illumination, waxing } = getMoonState(moment)
  return (
    <div className={`relative aspect-square ${className}`}>
      {!drawn && <MoonIcon illumination={illumination} waxing={waxing} className="size-full" />}
      <canvas ref={canvas} width={PIXELS} height={PIXELS} aria-hidden="true" className={`absolute inset-0 size-full ${drawn ? '' : 'invisible'}`} />
    </div>
  )
}
