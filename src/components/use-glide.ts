import { useEffect, useRef, useState } from 'react'
import { GLIDE_STEPS } from '../playback'
import { useReducedMotion } from '../use-reduced-motion'

const REST_SECONDS = 0.5

/**
 * A number that runs to each new target. During playback it goes at an even pace and never stops
 * between steps, which are `glideSeconds` apart. At rest it eases in. With null it follows at once,
 * as under a finger.
 */
export function useGlide(target: number, glideSeconds: number | null): number {
  const animate = !useReducedMotion()
  const [value, setValue] = useState(target)
  const shown = useRef(target)
  useEffect(() => {
    const from = shown.current
    if (from === target) return
    const show = (next: number) => {
      shown.current = next
      setValue(next)
    }
    if (!animate || glideSeconds === null) {
      show(target)
      return
    }
    const seconds = glideSeconds * GLIDE_STEPS || REST_SECONDS
    // The time of the frame on screen, so that the next one already moves.
    const began = Number(document.timeline.currentTime)
    let request = requestAnimationFrame(function glide(frame) {
      const share = Math.min(Math.max((frame - began) / 1000 / seconds, 0), 1)
      show(share === 1 ? target : from + (target - from) * (glideSeconds ? share : 1 - (1 - share) ** 3))
      if (share < 1) request = requestAnimationFrame(glide)
    })
    return () => cancelAnimationFrame(request)
  }, [target, glideSeconds, animate])
  return value
}

/**
 * A share from 0 to 1 that starts over with each lap, such as a year. Playback into the next lap comes
 * in from the start, instead of running all the way back. Steps of about a whole lap go straight there.
 */
export function useLapGlide(share: number, lap: number, glideSeconds: number | null): number {
  const last = useRef({ share, lap, passed: 0 })
  if (share !== last.current.share || lap !== last.current.lap) {
    const next = glideSeconds && lap > last.current.lap && share + 1 - last.current.share < 0.75
    last.current = { share, lap, passed: last.current.passed + (next ? 1 : 0) }
  }
  return Math.min(Math.max(useGlide(last.current.passed + share, glideSeconds) - last.current.passed, 0), 1)
}
