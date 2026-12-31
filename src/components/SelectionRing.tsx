import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useRef, type CSSProperties } from 'react'
import { GLIDE_STEPS } from '../playback'

interface SelectionRingProps {
  /** Cells from the first one. */
  column: number
  row: number
  glideSeconds: number
  /** The first cell. With an open end it would extend to the edge of the grid. */
  area: string
  /** The farthest that it slides, in cells. */
  reach?: number
  className: string
}

/** Marks the selected cell of a positioned grid. It slides along a row or a column, and fades over to a cell anywhere else. */
export function SelectionRing({ column, row, glideSeconds, area, reach = Infinity, className }: SelectionRingProps) {
  const last = useRef({ column, row, jumps: 0 })
  if (column !== last.current.column || row !== last.current.row) {
    const [across, down] = [Math.abs(column - last.current.column), Math.abs(row - last.current.row)]
    const jumped = (across > 0 && down > 0) || across + down > reach
    last.current = { column, row, jumps: last.current.jumps + Number(jumped) }
  }
  // Short enough to rest on each cell at a slow pace, instead of standing between two.
  const seconds = glideSeconds ? Math.min(glideSeconds * GLIDE_STEPS, 0.3) : 0.25
  return (
    <AnimatePresence initial={false}>
      <m.span
        key={last.current.jumps}
        aria-hidden="true"
        style={{ gridArea: area }}
        className="pointer-events-none absolute inset-0"
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        transition={{ duration: Math.min(seconds, 0.2) }}
      >
        <span
          style={{ '--column': column, '--row': row, transition: `translate ${seconds}s ${glideSeconds ? 'linear' : 'ease-out'}` } as CSSProperties}
          className={`block size-full ring-accent motion-reduce:transition-none! ${className}`}
        />
      </m.span>
    </AnimatePresence>
  )
}
