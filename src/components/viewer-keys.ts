import type { KeyboardEvent } from 'react'
import type { CameraActions } from '../viewer/camera-moves'

export const ZOOM_STEP = 0.75
const ROTATE_STEP = Math.PI / 12

const KEY_ACTIONS: Record<string, (viewer: CameraActions) => void> = {
  ArrowLeft: (viewer) => viewer.rotate(-ROTATE_STEP, 0),
  ArrowRight: (viewer) => viewer.rotate(ROTATE_STEP, 0),
  ArrowUp: (viewer) => viewer.rotate(0, -ROTATE_STEP),
  ArrowDown: (viewer) => viewer.rotate(0, ROTATE_STEP),
  '+': (viewer) => viewer.zoom(ZOOM_STEP),
  '=': (viewer) => viewer.zoom(ZOOM_STEP),
  '-': (viewer) => viewer.zoom(1 / ZOOM_STEP),
}

/** Arrow keys rotate a 3D view, plus and minus zoom, and Home resets it. */
export function pressViewerKey(event: KeyboardEvent, viewer: CameraActions, reset: () => void): void {
  const action = event.key === 'Home' ? reset : KEY_ACTIONS[event.key]
  if (!action || event.metaKey || event.ctrlKey || event.altKey) return
  event.preventDefault()
  action(viewer)
}
