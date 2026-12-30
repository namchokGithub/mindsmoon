import { useEffect, useRef, useState, type ReactNode } from 'react'
import { PHASE_NAMES } from '../astronomy/moon'
import type { DiagramName } from '../lessons'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS } from './controls'
import { MoonShape } from './MoonIcon'
import { SunMark } from './SunMark'

const TURN = 2 * Math.PI
const DEGREES = 360 / TURN
/** Half the refresh rate of most screens is smooth enough for motion this slow. */
const FRAME_MS = 32

interface Diagram {
  readonly label: string
  /** Seconds for one round. */
  readonly seconds: number
  /** Where it starts, and stays for people who prefer less motion. */
  readonly start: number
  /** Draws one instant, from 0 to 1 through the round, in a box of 320 by 160. */
  readonly draw: (progress: number) => ReactNode
}

const DIAGRAMS: Record<DiagramName, Diagram> = {
  phases: {
    label: 'The Moon goes round the Earth with its right half always in sunlight. Beside it, the phase seen from the Earth.',
    seconds: 16,
    start: 0.14,
    draw: drawPhases,
  },
  locking: {
    label: 'Two Moons go round the Earth. One turns once per orbit and keeps the same side to the Earth. The other does not turn and shows every side.',
    seconds: 12,
    start: 0.12,
    draw: drawLocking,
  },
  distance: {
    label: 'The Moon follows an ellipse, faster near the Earth. Beside it, its disc grows toward perigee and shrinks toward apogee.',
    seconds: 12,
    start: 0,
    draw: drawDistance,
  },
  tides: {
    label: 'The oceans bulge toward the Moon and away from it. The bulge is largest when the Sun and the Moon are in line, and smallest when they are at a right angle.',
    seconds: 18,
    start: 0,
    draw: drawTides,
  },
  eclipses: {
    label: 'A full moon passes above the Earth’s shadow. Another, near the plane of the Earth’s orbit, passes through it.',
    seconds: 14,
    start: 0.75,
    draw: drawEclipses,
  },
}

export default function LunarDiagram({ name }: { name: DiagramName }) {
  const { label, seconds, start, draw } = DIAGRAMS[name]
  const reducedMotion = useReducedMotion()
  /** Null follows the system setting. */
  const [choice, setChoice] = useState<boolean | null>(null)
  const playing = choice ?? !reducedMotion
  const [progress, setProgress] = useState(start)
  const figure = useRef<HTMLDivElement>(null)

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = 0
    const step = (now: number) => {
      frame = requestAnimationFrame(step)
      const elapsed = now - last
      if (elapsed < FRAME_MS) return
      last = now
      // The first frame, and one after a long break, moves on by a normal step.
      setProgress((latest) => (latest + Math.min(elapsed, 2 * FRAME_MS) / 1000 / seconds) % 1)
    }
    // Rests while scrolled away or folded up.
    const observer = new IntersectionObserver((entries) => {
      cancelAnimationFrame(frame)
      if (entries.at(-1)!.isIntersecting) frame = requestAnimationFrame(step)
    })
    observer.observe(figure.current!)
    return () => {
      observer.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [playing, seconds])

  return (
    <div ref={figure} className="light-up relative size-full">
      <svg viewBox="0 0 320 160" role="img" aria-label={label} className="size-full fill-secondary text-[11px]" textAnchor="middle">
        {draw(progress)}
      </svg>
      <div className="absolute right-0 bottom-0">
        <IconButton
          label={playing ? 'Pause drawing' : 'Play drawing'}
          icon={playing ? ICONS.pause : ICONS.play}
          onClick={() => setChoice(!playing)}
        />
      </div>
    </div>
  )
}

/** A globe with its right half in sunlight. */
function Globe({ x, y, radius, className = 'fill-primary' }: { x: number; y: number; radius: number; className?: string }) {
  return (
    <g transform={`translate(${x} ${y})`}>
      <circle r={radius} className="fill-border" />
      <path d={`M0${-radius}A${radius} ${radius} 0 0 1 0 ${radius}Z`} className={className} />
    </g>
  )
}

function Path({ x, y, radius }: { x: number; y: number; radius: number }) {
  return <circle cx={x} cy={y} r={radius} className="fill-none stroke-border" />
}

/** Counterclockwise from the right, as the Moon moves when seen from the north. */
const around = (x: number, y: number, radius: number, angle: number) => ({
  x: x + radius * Math.cos(angle),
  y: y - radius * Math.sin(angle),
})

function drawPhases(progress: number) {
  const angle = progress * TURN
  const moon = around(78, 80, 52, angle)
  return (
    <>
      <Path x={78} y={80} radius={52} />
      <Globe x={78} y={80} radius={13} />
      <Globe {...moon} radius={8} className="fill-highlight" />
      <path d="M174 62h-16m4-4-4 4 4 4M174 80h-16m4-4-4 4 4 4M174 98h-16m4-4-4 4 4 4" className="fill-none stroke-secondary" />
      <text x="166" y="120">Sunlight</text>
      <g transform="translate(248 66) scale(0.8)">
        <MoonShape illumination={(1 - Math.cos(angle)) / 2} waxing={progress < 0.5} textured />
      </g>
      <text x="248" y="128" className="fill-highlight">{PHASE_NAMES[Math.round(progress * 8) % 8]}</text>
      <text x="248" y="143">From the Earth</text>
    </>
  )
}

function drawLocking(progress: number) {
  const angle = progress * TURN
  const turning = (x: number, facing: number) => {
    const moon = around(x, 66, 46, angle)
    return (
      <>
        <Path x={x} y={66} radius={46} />
        <circle cx={x} cy={66} r="11" className="fill-secondary" />
        <g transform={`translate(${moon.x} ${moon.y}) rotate(${facing})`}>
          <circle r="11" className="fill-border" />
          <path d="M0 0h-11" className="stroke-highlight" strokeWidth="3" strokeLinecap="round" />
        </g>
      </>
    )
  }
  return (
    <>
      {turning(80, -angle * DEGREES)}
      {turning(226, 0)}
      <text x="80" y="143" className="fill-highlight">Turns once per orbit</text>
      <text x="226" y="143">If it did not turn</text>
    </>
  )
}

const ECCENTRICITY = 0.4
const PERIGEE_KM = 356_000
const APOGEE_KM = 407_000

function drawDistance(progress: number) {
  // Kepler's equation, so the Moon moves fastest at perigee.
  const mean = progress * TURN
  let eccentric = mean
  for (let i = 0; i < 8; i++) eccentric = mean + ECCENTRICITY * Math.sin(eccentric)
  const [long, short] = [72, 72 * Math.sqrt(1 - ECCENTRICITY ** 2)]
  const nearness = (1 + Math.cos(eccentric)) / 2
  const km = APOGEE_KM + (PERIGEE_KM - APOGEE_KM) * nearness
  return (
    <>
      <ellipse cx="96" cy="72" rx={long} ry={short} className="fill-none stroke-border" />
      <circle cx={96 + long * ECCENTRICITY} cy="72" r="11" className="fill-secondary" />
      <circle cx={96 + long * Math.cos(eccentric)} cy={72 - short * Math.sin(eccentric)} r="7" className="fill-highlight" />
      <text x="34" y="155">Apogee</text>
      <text x="158" y="155">Perigee</text>
      <path d="M24 86v55M168 86v55" className="stroke-border" strokeDasharray="2 3" />
      <g transform={`translate(256 66) scale(${(0.84 * PERIGEE_KM) / km})`}>
        <MoonShape illumination={1} waxing textured />
      </g>
      <circle cx="256" cy="66" r={(42 * PERIGEE_KM) / APOGEE_KM} className="fill-none stroke-background" strokeDasharray="3 3" />
      <text x="256" y="128">Dashed: at apogee</text>
    </>
  )
}

/** The Sun's share of the tide, against 1 for the Moon. */
const SUN_TIDE = 0.46

function drawTides(progress: number) {
  const angle = progress * TURN
  const [x, y] = [112, 76]
  const moon = around(x, y, 62, angle)
  // Both bulges repeat every half turn, so they add up as arrows at twice their angle.
  const across = Math.cos(2 * angle) + SUN_TIDE
  const up = Math.sin(2 * angle)
  const height = Math.hypot(across, up)
  const direction = Math.atan2(up, across) / 2
  const quarter = Math.abs(Math.sin(angle))
  const state = quarter < 0.35 ? 'Sun and Moon in line: high tides are highest' : quarter > 0.94 ? 'At a right angle: tides are smallest' : ''
  return (
    <>
      <Path x={x} y={y} radius={62} />
      <ellipse
        rx={31 + 8 * height}
        ry={31 - 4 * height}
        transform={`translate(${x} ${y}) rotate(${-direction * DEGREES})`}
        className="fill-secondary/40"
      />
      <circle cx={x} cy={y} r="24" className="fill-border" />
      <g transform={`translate(${x} ${y}) rotate(${-angle * DEGREES})`} className="fill-none stroke-highlight" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
        <path d="M4 0h16m-4-3.500 4 3.500-4 3.500M-20 0h7m-3-3 3 3-3 3" />
      </g>
      <circle cx={moon.x} cy={moon.y} r="8" className="fill-highlight" />
      <g transform={`translate(276 ${y})`}>
        <SunMark radius={13} />
      </g>
      <text x="276" y="116">Sun</text>
      <text x="136" y="155" className="fill-highlight">{state}</text>
    </>
  )
}

function drawEclipses(progress: number) {
  const eclipse = progress >= 0.5
  const pass = (progress * 2) % 1
  const moonY = eclipse ? 76 : 18
  // West to east, which is right to left with north up.
  const moonX = 134 - 116 * pass
  const visible = Math.min(1, pass / 0.08, (1 - pass) / 0.08)
  return (
    <>
      <clipPath id="eclipse-moon">
        <circle cx={moonX} cy={moonY} r="10" />
      </clipPath>
      <circle cx="76" cy="76" r="44" className="fill-elevated" />
      <circle cx="76" cy="76" r="26" className="fill-background" />
      <g opacity={visible}>
        <circle cx={moonX} cy={moonY} r="10" className="fill-highlight" />
        <g clipPath="url(#eclipse-moon)" className="fill-background">
          <circle cx="76" cy="76" r="44" opacity="0.3" />
          <circle cx="76" cy="76" r="26" opacity="0.75" />
        </g>
      </g>
      <path d="M250 63 168 68v16l82 5z" className="fill-background" />
      <path d="M166 76h136" className="stroke-border" strokeDasharray="2 3" />
      <Globe x={250} y={76} radius={13} />
      <g opacity={visible}>
        <circle cx="180" cy={moonY} r="5" className={eclipse && Math.abs(moonX - 76) < 26 ? 'fill-secondary' : 'fill-highlight'} />
      </g>
      <g transform="translate(300 76)">
        <SunMark radius={9} />
      </g>
      <text x="76" y="140">From the Earth</text>
      <text x="236" y="112">From the side</text>
      <text x="206" y="140" className="fill-highlight">{eclipse ? 'Eclipse' : 'No eclipse'}</text>
    </>
  )
}
