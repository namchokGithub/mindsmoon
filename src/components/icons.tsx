import type { ReactNode } from 'react'

/**
 * The celestial line icons of the tools. Each is an outline in a 24 by 24 box with a small solid Moon
 * or star. Parts move once while the button or link around them is hovered or focused: see `icon-hover`
 * in index.css, which also leaves the movement out for reduced motion.
 */
export interface IconProps {
  /** Width and height in pixels. */
  size?: number
  className?: string
  /** Names the icon for screen readers. Leave it out beside text or in a button with a label. */
  label?: string
}

function IconFrame({ size = 20, className = '', label, children }: IconProps & { children: ReactNode }) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role={label ? 'img' : undefined}
      aria-label={label}
      aria-hidden={label ? undefined : true}
      strokeWidth="1.6"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`shrink-0 fill-none stroke-current transition-transform duration-200 ease-out icon-press:scale-90 ${className}`}
    >
      {children}
    </svg>
  )
}

/** A part that moves or fades about its own centre. */
const PART = 'transition duration-200 ease-out transform-fill origin-center'
const SOLID = `${PART} fill-current stroke-none`

const at = (x: number, y: number) => `${+x.toFixed(2)} ${+y.toFixed(2)}`

/** A crescent open to the upper right. */
function crescent(x: number, y: number, radius: number): string {
  const inner = +(radius * 0.8).toFixed(2)
  const [top, right] = [at(x + radius * 0.26, y - radius * 0.97), at(x + radius * 0.97, y + radius * 0.26)]
  return `M${top}A${radius} ${radius} 0 1 0 ${right}A${inner} ${inner} 0 1 1 ${top}Z`
}

/** A star with four points, as on old sky charts. A quarter turn brings it back to the same shape. */
function star(x: number, y: number, radius: number): string {
  const waist = radius * 0.17
  const corners = [[1, -1, 1, 0], [1, 1, 0, 1], [-1, 1, -1, 0], [-1, -1, 0, -1]] as const
  return `M${at(x, y - radius)}${corners
    .map(([cx, cy, px, py]) => `Q${at(x + cx * waist, y + cy * waist)} ${at(x + px * radius, y + py * radius)}`)
    .join('')}Z`
}

/** A speaker with sound waves, or with a cross while muted. */
export function SoundIcon({ muted = false, ...props }: IconProps & { muted?: boolean }) {
  return (
    <IconFrame {...props}>
      <path d="M3.5 9.5v5h3.5l5 4v-13l-5 4z" />
      <g className={`${PART} ${muted ? 'scale-75 opacity-0' : 'icon-hover:translate-x-[0.6px]'}`}>
        <path d="M15.5 9.2a4 4 0 0 1 0 5.6" />
        <path d="M18.2 6.5a7.8 7.8 0 0 1 0 11" />
      </g>
      <path d="m16 9.7 4.6 4.6M20.6 9.7 16 14.3" className={`${PART} ${muted ? 'icon-hover:scale-110' : 'scale-75 opacity-0'}`} />
    </IconFrame>
  )
}

/** A calendar with a crescent on its page. */
export function EventsIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <rect x="3.5" y="5" width="17" height="15.5" rx="2.5" />
      <path d="M8 3v3.7M16 3v3.7" />
      <path d={crescent(11.8, 13.6, 3.9)} className={`${SOLID} icon-hover:-rotate-[24deg]`} />
    </IconFrame>
  )
}

/** A crescent holding a sparkle. */
export function BirthdayIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d={crescent(11, 13, 8)} />
      <path d={star(18, 6.4, 3.6)} className={`${SOLID} icon-hover:scale-110 icon-hover:rotate-90`} />
    </IconFrame>
  )
}

/** A first quarter and a waning crescent. */
export function CompareIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <g className={`${PART} icon-hover:-translate-[0.6px]`}>
        <circle cx="7.7" cy="7.7" r="4.7" />
        <path d="M7.7 3a4.7 4.7 0 0 1 0 9.4z" className="fill-current stroke-none" />
      </g>
      <g className={`${PART} icon-hover:translate-[0.6px]`}>
        <circle cx="16.3" cy="16.3" r="4.7" />
        <path d="M16.3 11.6a4.7 4.7 0 0 0 0 9.4 2.4 4.7 0 0 1 0-9.4z" className="fill-current stroke-none" />
      </g>
    </IconFrame>
  )
}

/** The three joined points of sharing, one of them a star. */
export function ShareIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="6" cy="12.5" r="2.7" />
      <circle cx="17.5" cy="18" r="2.7" />
      <path d="m8.5 13.7 6.5 3.1M8.5 11.1l4.7-2.5" />
      <path d={star(17.3, 6.4, 4.4)} className={`${SOLID} icon-hover:scale-110 icon-hover:rotate-90`} />
    </IconFrame>
  )
}

/** An open atlas with the Moon on one page and a star on the other. */
export function LearnIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <path d="M12 6.8C10.3 5.6 8.2 5 5.7 5H3.5a1 1 0 0 0-1 1v11.5a1 1 0 0 0 1 1h2.7c2.3 0 4.3.5 5.8 1.7 1.5-1.2 3.5-1.7 5.8-1.7h2.7a1 1 0 0 0 1-1V6a1 1 0 0 0-1-1h-2.2c-2.5 0-4.6.6-6.3 1.8zM12 6.8v13.4" />
      <path d={crescent(7, 12, 2.6)} className={`${SOLID} icon-hover:-translate-y-[0.8px]`} />
      <path d={star(16.9, 11.8, 3)} className={`${SOLID} icon-hover:-translate-y-[0.8px] icon-hover:rotate-90`} />
    </IconFrame>
  )
}

/** What else there is: a star between two moons. */
export function MoreIcon(props: IconProps) {
  return (
    <IconFrame {...props}>
      <circle cx="4.5" cy="12" r="1.7" className="fill-current stroke-none" />
      <path d={star(12, 12, 4.4)} className={`${SOLID} icon-hover:rotate-90`} />
      <circle cx="19.5" cy="12" r="1.7" className="fill-current stroke-none" />
    </IconFrame>
  )
}
