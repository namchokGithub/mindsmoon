import { useEffect, useRef, useState } from 'react'

const TRACK = `${import.meta.env.BASE_URL}the_mountain-space-438391.mp3`
const VOLUME = 0.3

/**
 * Background music. Browsers refuse sound before the first click or key, so it starts then.
 */
export function useMusic(wanted: boolean, onWantedChange: (wanted: boolean) => void) {
  const button = useRef<HTMLButtonElement>(null)
  const audio = useRef<HTMLAudioElement | null>(null)
  /** Seconds into the track, to go on from after a pause. */
  const position = useRef(0)
  const [playing, setPlaying] = useState(false)

  // Rejects when refused or when a pause cuts it short. The button then still shows it as off.
  const play = () => void audio.current?.play().catch(() => {})

  useEffect(() => {
    if (!wanted) return
    const track = new Audio(TRACK)
    audio.current = track
    // Downloads when it starts, so that it does not slow down the Moon.
    track.preload = 'none'
    track.loop = true
    track.volume = VOLUME
    track.currentTime = position.current
    const onGesture = (event: Event) => {
      // The button does its own starting, and would otherwise find the music on and stop it.
      if (!button.current?.contains(event.target as Node)) play()
    }
    const stopWaiting = () => {
      document.removeEventListener('click', onGesture)
      document.removeEventListener('keydown', onGesture)
    }
    track.onplay = () => {
      stopWaiting()
      setPlaying(true)
    }
    // Also fires for the media keys of the keyboard.
    track.onpause = () => setPlaying(false)
    track.onerror = () => onWantedChange(false)
    document.addEventListener('click', onGesture)
    document.addEventListener('keydown', onGesture)
    play()
    return () => {
      stopWaiting()
      track.onplay = track.onpause = track.onerror = null
      track.pause()
      position.current = track.currentTime
      audio.current = null
      setPlaying(false)
    }
    // The setter only passes the change on, so a new one is no reason to start again.
  }, [wanted])

  const toggle = () => {
    if (playing) onWantedChange(false)
    else if (wanted) play()
    else onWantedChange(true)
  }
  return { button, playing, toggle }
}
