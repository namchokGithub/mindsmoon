import { useEffect, useRef, useState } from 'react'
import picture from '../assets/mascot.webp'
import { useReducedMotion } from '../use-reduced-motion'

/** The animation, on a player and data that load only here. Its picture stands in until then, and when motion is off. */
export function Mascot({ className }: { className: string }) {
  const container = useRef<HTMLDivElement>(null)
  const [playing, setPlaying] = useState(false)
  const [loaded, setLoaded] = useState(false)
  const still = useReducedMotion()

  useEffect(() => {
    if (still) return
    let current = true
    let stop: (() => void) | undefined
    Promise.all([import('lottie-web/build/player/lottie_light'), import('../assets/mascot.json')]).then(
      ([{ default: lottie }, { default: data }]) => {
        if (!current) return
        const animation = lottie.loadAnimation({
          container: container.current!,
          renderer: 'svg',
          // A copy, because the player writes into it.
          animationData: { ...structuredClone(data), assets: data.assets.map((asset) => ({ ...asset, p: picture })) },
        })
        animation.addEventListener('DOMLoaded', () => setPlaying(true))
        stop = () => animation.destroy()
      },
      // The picture stays.
      () => {},
    )
    return () => {
      current = false
      stop?.()
      setPlaying(false)
    }
  }, [still])

  return (
    <div role="img" aria-label="The MindsMoon mascot, a smiling silver slime with a crescent crown" className={`aspect-square ${className}`}>
      {/* Where the first frame of the animation draws it. */}
      <img
        src={picture}
        alt=""
        onLoad={() => setLoaded(true)}
        className={`absolute top-[12.5%] left-[5%] w-[90%] max-w-none transition-opacity duration-500 ${loaded ? '' : 'opacity-0'} ${playing ? 'invisible' : ''}`}
      />
      <div ref={container} className={`absolute inset-0 ${playing ? '' : 'invisible'}`} />
    </div>
  )
}
