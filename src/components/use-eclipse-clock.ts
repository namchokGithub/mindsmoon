import { useCallback, useEffect, useRef, useState } from 'react'
import { isDuring, type LunarEclipse } from '../astronomy/eclipse'
import { GLIDE_STEPS } from '../playback'
import { useReducedMotion } from '../use-reduced-motion'

const MINUTE = 60_000
/** Eclipse time for each second of playback. A whole eclipse then takes about 20 seconds. */
const RATE = 16 * MINUTE
/** How often playback tells the rest of the page the time. The drawing itself moves every frame. */
const REPORT_MS = 250
const SEEK_SECONDS = 0.5

interface EclipseClock {
  /** The time to draw. It runs smoothly between the moments of the page. */
  readonly now: number
  readonly playing: boolean
  readonly togglePlaying: () => void
  /** Goes to a time at once, for controls that the Moon has to follow without delay. */
  readonly moveTo: (time: number) => void
}

/**
 * Plays an eclipse through in minutes, and moves the Moon along its path when the page picks another
 * moment. `glideSeconds` is the time between the steps of the page's own playback.
 */
export function useEclipseClock(eclipse: LunarEclipse, moment: Date, glideSeconds: number, onMoment: (moment: Date) => void): EclipseClock {
  const target = moment.getTime()
  const [now, setNow] = useState(target)
  const [playing, setPlaying] = useState(false)
  const animate = !useReducedMotion()
  const shown = useRef(target)
  /** The last moment that playback reported. Any other comes from somewhere else, and ends playback. */
  const reported = useRef(target)
  const start = eclipse.contacts[0]!.time.getTime()
  const end = eclipse.contacts.at(-1)!.time.getTime()

  const show = (time: number) => {
    shown.current = time
    setNow(time)
  }
  const report = useCallback(
    (time: number) => {
      reported.current = time
      onMoment(new Date(time))
    },
    [onMoment],
  )

  useEffect(() => {
    if (target === reported.current && target !== shown.current && playing) return
    setPlaying(false)
    reported.current = target
    if (target === shown.current) return
    // From outside the eclipse there is no path to follow. Playback comes in at the nearer end of it.
    const from = glideSeconds ? Math.min(Math.max(shown.current, start), end) : shown.current
    if (!animate || !isDuring(eclipse, new Date(from)) || !isDuring(eclipse, moment)) {
      show(target)
      return
    }
    const seconds = glideSeconds * GLIDE_STEPS || SEEK_SECONDS
    let request = requestAnimationFrame(function seek(frame) {
      const share = Math.min(Math.max((frame - began) / 1000 / seconds, 0), 1)
      show(from + (target - from) * (glideSeconds ? share : 1 - (1 - share) ** 3))
      if (share < 1) request = requestAnimationFrame(seek)
    })
    // The time of the frame on screen, so that the next one already moves.
    const began = Number(document.timeline.currentTime)
    return () => cancelAnimationFrame(request)
    // Only a new moment starts a move. The rest is read when it does.
  }, [target])

  useEffect(() => {
    if (!playing) return
    let last = performance.now()
    let lastReport = last
    let request = requestAnimationFrame(function play(frame) {
      const time = Math.min(shown.current + (Math.max(frame - last, 0) / 1000) * RATE, end)
      last = frame
      if (time === end) {
        show(end)
        report(end)
        setPlaying(false)
        return
      }
      if (animate) show(time)
      else shown.current = time
      if (frame - lastReport >= REPORT_MS) {
        lastReport = frame
        report(Math.round(time / MINUTE) * MINUTE)
        if (!animate) setNow(time)
      }
      request = requestAnimationFrame(play)
    })
    return () => cancelAnimationFrame(request)
  }, [playing, animate, end, report])

  const togglePlaying = () => {
    if (playing) {
      setPlaying(false)
      const minute = Math.min(Math.max(Math.round(shown.current / MINUTE) * MINUTE, start), end)
      show(minute)
      report(minute)
      return
    }
    if (shown.current < start || shown.current >= end) {
      show(start)
      report(start)
    }
    setPlaying(true)
  }
  const moveTo = (time: number) => {
    setPlaying(false)
    show(time)
    report(time)
  }
  return { now, playing, togglePlaying, moveTo }
}
