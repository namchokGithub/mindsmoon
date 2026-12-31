import { useRef, type PointerEvent } from 'react'

/** How a finger let go: with a flick, or at rest. */
export type Release = 'up' | 'down' | 'still'

/** Movement before a press becomes a drag. Until then it can still be a click. */
const SLOP = 6
/** Pixels per millisecond. */
const FLICK = 0.35
/** A finger that stopped for this long no longer flicks. */
const REST_MS = 80

interface VerticalDrag {
  enabled: boolean
  onStart: () => void
  /** Pixels below the start, negative above it. */
  onMove: (down: number) => void
  onEnd: (down: number, release: Release) => void
}

/**
 * Handlers for the part that a finger holds. Buttons in it keep their clicks. Give it `touch-none`, so
 * that the browser does not scroll with the same finger.
 */
export function useVerticalDrag({ enabled, onStart, onMove, onEnd }: VerticalDrag) {
  const drag = useRef<{ id: number; from: number; y: number; at: number; speed: number; moving: boolean } | null>(null)
  if (!enabled) return {}
  const end = (event: PointerEvent, cancelled: boolean) => {
    const current = drag.current
    if (!current || current.id !== event.pointerId) return
    drag.current = null
    if (!current.moving) return
    const flicked = !cancelled && event.timeStamp - current.at < REST_MS && Math.abs(current.speed) > FLICK
    onEnd(current.y - current.from, !flicked ? 'still' : current.speed > 0 ? 'down' : 'up')
  }
  return {
    onPointerDown: (event: PointerEvent) => {
      if (event.button !== 0 || drag.current?.moving) return
      drag.current = { id: event.pointerId, from: event.clientY, y: event.clientY, at: event.timeStamp, speed: 0, moving: false }
    },
    onPointerMove: (event: PointerEvent<HTMLElement>) => {
      const current = drag.current
      if (!current || current.id !== event.pointerId) return
      if (!current.moving) {
        if (Math.abs(event.clientY - current.from) < SLOP) return
        current.moving = true
        // From here on the press belongs to the whole part, so letting go does not click a button in it.
        event.currentTarget.setPointerCapture(event.pointerId)
        onStart()
      }
      const elapsed = event.timeStamp - current.at
      if (elapsed > 0) current.speed = (event.clientY - current.y) / elapsed
      current.y = event.clientY
      current.at = event.timeStamp
      onMove(current.y - current.from)
    },
    onPointerUp: (event: PointerEvent) => end(event, false),
    onPointerCancel: (event: PointerEvent) => end(event, true),
  }
}
