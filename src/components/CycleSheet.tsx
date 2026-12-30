import { useMemo, useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react'
import { MAX_DATE, MIN_DATE, localInstant } from '../astronomy/calendar-date'
import { getLunarCycle, sampleMoon, type CycleSample, type LunarCycle } from '../astronomy/cycle'
import { formatDistance, formatIllumination, formatInstantDate, formatInstantTime } from '../format'
import { IconButton, ICONS } from './controls'
import { MoonIcon } from './MoonIcon'
import { Sheet } from './Sheet'

const WIDTH = 340
const HEIGHT = 96
const HOUR = 3_600_000
const DAY = 24 * HOUR

interface CycleSheetProps {
  moment: Date
  onMoment: (moment: Date) => void
  onClose: () => void
}

/** One lunation: its eight phases, and how light and distance change through it. */
export function CycleSheet({ moment, onMoment, onClose }: CycleSheetProps) {
  const cycle = getLunarCycle(moment)
  const { start, end, phases, samples, apsides } = cycle
  /** Time under the pointer, or null to read the selected moment. */
  const [pointed, setPointed] = useState<Date | null>(null)
  const read = pointed ?? moment
  const reading = useMemo(() => sampleMoon(new Date(read.getTime())), [read.getTime()])
  const selected = useMemo(() => sampleMoon(new Date(moment.getTime())), [moment.getTime()])
  const nearest = phases.reduce((best, phase) =>
    Math.abs(phase.time.getTime() - moment.getTime()) < Math.abs(best.time.getTime() - moment.getTime()) ? phase : best,
  )
  const first = localInstant(MIN_DATE, 0)
  const last = localInstant({ ...MAX_DATE, year: MAX_DATE.year + 1, month: 1, day: 1 }, 0)

  /** Goes to the cycle around an instant, as far into it as the moment is into this one. */
  const turnTo = (within: Date) => {
    const other = getLunarCycle(within)
    const share = (moment.getTime() - start.getTime()) / (end.getTime() - start.getTime())
    onMoment(new Date(other.start.getTime() + share * (other.end.getTime() - other.start.getTime())))
  }

  const distances = samples.map(({ distanceKm }) => distanceKm)
  const [low, high] = [Math.min(...distances), Math.max(...distances)]
  const chart = { cycle, selected, reading, onPoint: setPointed, onMoment }

  return (
    <Sheet title="Lunar cycle" onClose={onClose}>
      <div className="-ml-2 flex items-center">
        <IconButton
          label="Previous cycle"
          icon={ICONS.previous}
          disabled={start <= first}
          onClick={() => turnTo(new Date(start.getTime() - DAY))}
        />
        <p aria-live="polite" className="text-sm font-medium tabular-nums">
          {formatInstantDate(start)} to {formatInstantDate(end)}
        </p>
        <IconButton
          label="Next cycle"
          icon={ICONS.next}
          disabled={end >= last}
          onClick={() => turnTo(new Date(end.getTime() + DAY))}
        />
      </div>
      <p className="mt-2 mb-4 text-sm text-primary tabular-nums">
        {formatInstantDate(read)} <span className="text-secondary">{formatInstantTime(read)}</span>
      </p>

      <Chart {...chart} title="Illumination" format={({ illumination }) => formatIllumination(illumination)} share={({ illumination }) => illumination} top="100%" bottom="0%" />
      <Chart
        {...chart}
        title="Distance from the Earth"
        format={({ distanceKm }) => formatDistance(distanceKm)}
        share={({ distanceKm }) => (distanceKm - low) / (high - low)}
        top={formatDistance(high)}
        bottom={formatDistance(low)}
      >
        {apsides.map(({ kind, time, distanceKm }) => {
          const x = toX(cycle, time)
          const near = kind === 'perigee'
          return (
            <g key={time.getTime()}>
              <circle cx={x} cy={toY((distanceKm - low) / (high - low))} r="4" className="fill-highlight stroke-surface" strokeWidth="2" />
              <text
                x={Math.min(Math.max(x, 24), WIDTH - 24)}
                y={near ? HEIGHT - 14 : 20}
                textAnchor="middle"
                className="fill-primary text-[11px]"
              >
                {near ? 'Perigee' : 'Apogee'}
              </text>
            </g>
          )
        })}
      </Chart>

      <h3 className="mt-5 mb-1 text-sm font-medium">Phases of this cycle</h3>
      <ol className="-mx-2">
        {[...phases, ...apsides]
          .sort((a, b) => a.time.getTime() - b.time.getTime())
          .map((item) => {
            const current = item.time.getTime() === moment.getTime()
            const allowed = item.time >= first && item.time < last
            return (
              <li key={'name' in item ? item.name : `${item.kind}-${item.time.getTime()}`}>
                <button
                  type="button"
                  aria-current={current || undefined}
                  aria-disabled={!allowed}
                  onClick={() => allowed && onMoment(item.time)}
                  className={`flex min-h-10 w-full items-center gap-3 rounded-lg px-2 text-left text-sm tabular-nums transition-colors hover:bg-elevated aria-disabled:cursor-default aria-disabled:opacity-40 ${
                    current ? 'ring-2 ring-accent' : item === nearest ? 'bg-elevated' : ''
                  }`}
                >
                  {'name' in item ? (
                    <MoonIcon illumination={item.illumination} waxing={item.waxing} className="size-6 shrink-0" />
                  ) : (
                    <span className="grid size-6 shrink-0 place-items-center">
                      <span className="size-2 rounded-full bg-highlight" />
                    </span>
                  )}
                  {'name' in item ? item.name : `${item.kind === 'perigee' ? 'Perigee' : 'Apogee'}, ${formatDistance(item.distanceKm)}`}
                  <time dateTime={item.time.toISOString()} className="ml-auto pl-2 whitespace-nowrap text-secondary">
                    {formatInstantDate(item.time).replace(/ \d{4}$/, '')} {formatInstantTime(item.time)}
                  </time>
                </button>
              </li>
            )
          })}
      </ol>
      <p className="mt-4 text-xs text-secondary">
        New, quarter and full moons are exact instants. The crescent and gibbous phases last days, so their middle is
        listed, when the Moon stands an odd multiple of 45° from the Sun. Distance has its own rhythm of about 27.6 days,
        so perigee and apogee drift through the phases.
      </p>
    </Sheet>
  )
}

const toX = ({ start, end }: LunarCycle, time: Date) =>
  ((time.getTime() - start.getTime()) / (end.getTime() - start.getTime())) * WIDTH
/** Leaves room above and below for the ends of the line. */
const toY = (share: number) => 6 + (1 - share) * (HEIGHT - 12)

interface ChartProps {
  cycle: LunarCycle
  selected: CycleSample
  /** The sample under the pointer, or the selected one. */
  reading: CycleSample
  title: string
  format: (sample: CycleSample) => string
  /** Height of a sample on the chart, 0 to 1. */
  share: (sample: CycleSample) => number
  top: string
  bottom: string
  onPoint: (time: Date | null) => void
  onMoment: (time: Date) => void
  children?: ReactNode
}

/** A curve over the cycle. Pointing reads a time, and a click, drag or arrow key selects it. */
function Chart({ cycle, selected, reading, title, format, share, top, bottom, onPoint, onMoment, children }: ChartProps) {
  const moment = selected.time
  const plot = useRef<HTMLDivElement>(null)
  const { start, end, phases, samples } = cycle
  const curve = samples.map((sample) => `${toX(cycle, sample.time).toFixed(1)} ${toY(share(sample)).toFixed(1)}`).join('L')
  const selectedX = toX(cycle, moment)

  const timeAt = (event: PointerEvent): Date => {
    const { left, width } = plot.current!.getBoundingClientRect()
    const along = Math.min(Math.max((event.clientX - left) / width, 0), 1)
    const time = start.getTime() + along * (end.getTime() - start.getTime())
    // Rounding must not leave the cycle, and its end belongs to the next one.
    return new Date(Math.min(Math.max(Math.round(time / HOUR) * HOUR, start.getTime()), end.getTime() - HOUR))
  }
  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const steps: Record<string, number> = { ArrowLeft: -DAY, ArrowDown: -DAY, ArrowRight: DAY, ArrowUp: DAY, PageDown: -7 * DAY, PageUp: 7 * DAY }
    const step = steps[event.key]
    if (step === undefined) return
    event.preventDefault()
    onPoint(null)
    onMoment(new Date(moment.getTime() + step))
  }

  return (
    <div className="mb-4">
      <div className="mb-1 flex justify-between text-sm">
        <h3 className="text-secondary">{title}</h3>
        <p className="tabular-nums">{format(reading)}</p>
      </div>
      <div
        ref={plot}
        role="slider"
        tabIndex={0}
        aria-label={`${title} through the cycle`}
        aria-valuemin={0}
        aria-valuemax={Math.round((end.getTime() - start.getTime()) / DAY)}
        aria-valuenow={Math.round((moment.getTime() - start.getTime()) / DAY)}
        aria-valuetext={`${formatInstantDate(moment)}, ${format(selected)}`}
        onKeyDown={onKeyDown}
        onPointerDown={(event) => {
          if (event.button !== 0) return
          event.currentTarget.setPointerCapture(event.pointerId)
          onMoment(timeAt(event))
        }}
        onPointerMove={(event) => {
          const time = timeAt(event)
          onPoint(time)
          if (event.currentTarget.hasPointerCapture(event.pointerId)) onMoment(time)
        }}
        onPointerLeave={() => onPoint(null)}
        className="cursor-crosshair touch-pan-y rounded-lg select-none"
      >
        <svg viewBox={`0 0 ${WIDTH} ${HEIGHT}`} aria-hidden="true" className="block w-full overflow-visible">
          <path d={`M0 ${toY(1)}H${WIDTH}M0 ${toY(0)}H${WIDTH}`} className="stroke-border" strokeWidth="1" />
          {phases.filter((_, i) => i % 2 === 0 && i > 0).map(({ name, time }) => (
            <line key={name} x1={toX(cycle, time)} x2={toX(cycle, time)} y1={toY(1)} y2={toY(0)} className="stroke-border" strokeWidth="1" />
          ))}
          <path d={`M${curve}L${WIDTH} ${toY(0)}L0 ${toY(0)}Z`} className="fill-primary/10" />
          <path d={`M${curve}`} className="fill-none stroke-primary" strokeWidth="2" strokeLinejoin="round" />
          {children}
          <line x1={selectedX} x2={selectedX} y1="0" y2={HEIGHT} className="stroke-accent" strokeWidth="2" />
          <circle cx={toX(cycle, reading.time)} cy={toY(share(reading))} r="4.5" className="fill-highlight stroke-surface" strokeWidth="2" />
        </svg>
      </div>
      <div className="mt-1 flex justify-between text-xs text-secondary tabular-nums">
        <span>{bottom} at the bottom</span>
        <span>{top} at the top</span>
      </div>
    </div>
  )
}
