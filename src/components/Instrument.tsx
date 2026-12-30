import { memo, useId, type ReactNode } from 'react'
import { FRAME, HALF, textArc, wavePath } from './instrument-geometry'

/** The parts that the zodiac wheel and the eclipse share, so that both read as one set of instruments. */

interface ArcTextProps {
  longitude: number
  radius: number
  size: number
  className?: string
  children: ReactNode
}

export function ArcText({ longitude, radius, size, className, children }: ArcTextProps) {
  const id = useId()
  return (
    <>
      <path id={id} d={textArc(longitude, radius, size)} fill="none" />
      {/* Ligatures would close the gaps that the letter spacing opens. */}
      <text className={className} textAnchor="middle" style={{ fontVariantLigatures: 'none' }}>
        <textPath href={`#${id}`} startOffset="50%">
          {children}
        </textPath>
      </text>
    </>
  )
}

/** An engraved edge. A braid and not a row of marks, which would read as another scale. */
const BRAID = [0, 0.5].map((phase) => wavePath((FRAME.outer + FRAME.inner) / 2, 3, 90, phase)).join('')

export const InstrumentFrame = memo(function InstrumentFrame() {
  return (
    <g className="fill-none stroke-orbit" strokeWidth="0.75">
      <circle r={FRAME.outer} className="fill-background/85 stroke-secondary/70" />
      <circle r={FRAME.inner} />
      <path d={BRAID} strokeWidth="0.6" />
    </g>
  )
})

interface InstrumentTooltipProps {
  /** What it describes, in the units of the drawing. */
  at: readonly [x: number, y: number]
  title: string
  lines: readonly string[]
}

/** Beside what it describes, on the side of the centre, so that it stays inside the drawing. */
export function InstrumentTooltip({ at: [x, y], title, lines }: InstrumentTooltipProps) {
  return (
    <div
      aria-hidden="true"
      style={{
        left: `${50 + (x / HALF) * 50}%`,
        top: `${50 + (y / HALF) * 50}%`,
        translate: `${-50 - (x / HALF) * 50}% ${y < 0 ? '0.375rem' : 'calc(-100% - 0.375rem)'}`,
      }}
      className="pointer-events-none absolute z-10 rounded-lg border border-orbit bg-elevated/95 px-3 py-2 text-xs whitespace-nowrap text-primary light-up"
    >
      <p className="font-display text-sm font-medium text-highlight">{title}</p>
      {lines.map((line) => (
        <p key={line}>{line}</p>
      ))}
    </div>
  )
}
