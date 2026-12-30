import type { EventKind, LunarEvent } from '../astronomy/events'

/** Shapes, not colours, tell events apart, because the accent colour is kept for selection. */
const MARKS: Record<EventKind, { path: string; filled: boolean }> = {
  'new-moon': { path: 'M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3', filled: false },
  'first-quarter': { path: 'M7 2a6 6 0 0 1 0 12z', filled: true },
  'full-moon': { path: 'M8 3a5 5 0 1 0 0 10A5 5 0 0 0 8 3', filled: true },
  'last-quarter': { path: 'M9 2a6 6 0 0 0 0 12z', filled: true },
  'lunar-eclipse': { path: 'M8 1.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13M8 6a2 2 0 1 0 0 4 2 2 0 0 0 0-4', filled: false },
  supermoon: { path: 'M8 1 10 6 15 8 10 10 8 15 6 10 1 8 6 6z', filled: true },
  micromoon: { path: 'M8 1 10 6 15 8 10 10 8 15 6 10 1 8 6 6z', filled: false },
  perigee: { path: 'M2.5 4h11L8 13z', filled: true },
  apogee: { path: 'M2.5 12h11L8 3z', filled: false },
}

/** A calendar cell has room for one mark, so the rarest event gets it. */
const RAREST_FIRST: readonly EventKind[] = [
  'lunar-eclipse',
  'supermoon',
  'micromoon',
  'perigee',
  'apogee',
  'full-moon',
  'new-moon',
  'first-quarter',
  'last-quarter',
]

export function rarestKind(events: readonly LunarEvent[]): EventKind {
  return RAREST_FIRST.find((kind) => events.some((event) => event.kind === kind))!
}

export function EventMark({ kind, className }: { kind: EventKind; className: string }) {
  const { path, filled } = MARKS[kind]
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      strokeWidth="2"
      strokeLinejoin="round"
      className={`stroke-current ${filled ? 'fill-current' : 'fill-none'} ${className}`}
    >
      <path d={path} />
    </svg>
  )
}
