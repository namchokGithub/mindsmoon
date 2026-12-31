import * as m from 'motion/react-m'
import { useMemo, useState } from 'react'
import { localInstant, MAX_YEAR, MIN_YEAR, type CalendarDate } from '../astronomy/calendar-date'
import { getDayPhase, getMoonState } from '../astronomy/moon'
import { formatDate, formatDistance, formatIllumination } from '../format'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS } from './controls'
import { MoonDisc } from './MoonDisc'
import { Sheet } from './Sheet'
import { UnifiedDatePicker } from './UnifiedDatePicker'

/** Mean synodic month in days, used as the consistent upper bound for Moon age bars. */
const SYNODIC_MONTH_DAYS = 29.530588853
/** Covers extreme lunar perigee (~356,400 km) to extreme apogee (~406,700 km) across 1998–2100. */
const DISTANCE_MIN_KM = 356_000
const DISTANCE_MAX_KM = 407_000

const clamp01 = (value: number) => Math.min(Math.max(value, 0), 1)

interface CompareSheetProps {
  selected: CalendarDate
  today: CalendarDate
  thai: boolean
  /** Allows comparing earlier birth dates (down to 1900) when opened from Birthday Moon. */
  minYear?: number
  onClose: () => void
}

export function CompareSheet({ selected, today, thai, minYear = MIN_YEAR, onClose }: CompareSheetProps) {
  const [first, setFirst] = useState(selected)
  const [second, setSecond] = useState(today)
  const pickerMinYear = Math.min(minYear, first.year, second.year)
  const animate = !useReducedMotion()
  const a = useMoon(first)
  const b = useMoon(second)

  const illuminationDiff = Math.abs(a.state.illumination - b.state.illumination) * 100
  const ageDiff = Math.abs(a.state.ageDays - b.state.ageDays)
  const nearer = Math.round(Math.abs(a.state.distanceKm - b.state.distanceKm) / 100) * 100

  const swapDates = () => {
    setFirst(second)
    setSecond(first)
  }

  return (
    <Sheet title="Compare Moons" wide snaps={[0.8, 0.94]} onClose={onClose}>
      <div className="grid grid-cols-[minmax(0,1fr)_auto_minmax(0,1fr)] items-center gap-2 sm:gap-3">
        <UnifiedDatePicker
          label="First date"
          value={first}
          minYear={pickerMinYear}
          maxYear={MAX_YEAR}
          thai={thai}
          align="start"
          onChange={setFirst}
        />
        <IconButton label="Swap dates" icon={ICONS.swap} onClick={swapDates} />
        <UnifiedDatePicker
          label="Second date"
          value={second}
          minYear={pickerMinYear}
          maxYear={MAX_YEAR}
          thai={thai}
          align="end"
          onChange={setSecond}
        />
      </div>

      <div className="mt-5 grid grid-cols-2 gap-4 text-center pocket:mt-4 sm:gap-6">
        {[
          { label: formatDate(first), noon: a.noon, phaseName: a.name },
          { label: formatDate(second), noon: b.noon, phaseName: b.name },
        ].map(({ label, noon, phaseName }, index) => (
          <figure key={index} className="min-w-0">
            <CrossfadeMoon
              moment={noon}
              animate={animate}
              className="mx-auto w-full max-w-36 sm:max-w-44 pocket:max-w-28"
            />
            <figcaption className="mt-2.5 min-h-5 truncate pocket:mt-1.5 type-heading text-sm text-highlight" aria-label={`${label}, ${phaseName}`}>
              {phaseName}
            </figcaption>
          </figure>
        ))}
      </div>

      <section aria-label="Astronomical comparison" className="mt-6 divide-y pocket:mt-3 divide-border/60 border-t border-border/60">
        <ComparisonMetric
          label="Illumination"
          diff={`Δ ${illuminationDiff.toFixed(1)}%`}
          values={[formatIllumination(a.state.illumination), formatIllumination(b.state.illumination)]}
          ratios={[clamp01(a.state.illumination), clamp01(b.state.illumination)]}
          rawValues={[a.state.illumination * 100, b.state.illumination * 100]}
          min={0}
          max={100}
          scale={['0%', '100%']}
          animate={animate}
        />
        <ComparisonMetric
          label="Moon age"
          diff={`Δ ${ageDiff.toFixed(1)} days`}
          values={[`${a.state.ageDays.toFixed(1)} days`, `${b.state.ageDays.toFixed(1)} days`]}
          ratios={[clamp01(a.state.ageDays / SYNODIC_MONTH_DAYS), clamp01(b.state.ageDays / SYNODIC_MONTH_DAYS)]}
          rawValues={[a.state.ageDays, b.state.ageDays]}
          min={0}
          max={SYNODIC_MONTH_DAYS}
          scale={['0 d', '29.5 d']}
          animate={animate}
        />
        <ComparisonMetric
          label="Distance"
          diff={`Δ ${formatDistance(nearer)}`}
          values={[formatDistance(a.state.distanceKm), formatDistance(b.state.distanceKm)]}
          ratios={[
            clamp01((a.state.distanceKm - DISTANCE_MIN_KM) / (DISTANCE_MAX_KM - DISTANCE_MIN_KM)),
            clamp01((b.state.distanceKm - DISTANCE_MIN_KM) / (DISTANCE_MAX_KM - DISTANCE_MIN_KM)),
          ]}
          rawValues={[a.state.distanceKm, b.state.distanceKm]}
          min={DISTANCE_MIN_KM}
          max={DISTANCE_MAX_KM}
          scale={['356,000 km', '407,000 km']}
          animate={animate}
        />
      </section>

      <p className="mt-5 min-h-8 text-xs pocket:mt-3 leading-relaxed text-secondary">
        {nearer > 0 &&
          `The ${a.state.distanceKm < b.state.distanceKm ? 'first' : 'second'} Moon is ${formatDistance(nearer)} nearer. `}
        Both at noon in your browser’s timezone, drawn at the same size.
      </p>
    </Sheet>
  )
}

function useMoon(date: CalendarDate) {
  return useMemo(() => {
    const noon = localInstant(date, 12)
    return { noon, name: getDayPhase(date).name, state: getMoonState(noon) }
  }, [date])
}

/** Independently crossfades a single Moon preview when its date changes, without layout shift. */
function CrossfadeMoon({ moment, animate, className }: { moment: Date; animate: boolean; className: string }) {
  const time = moment.getTime()
  const [shown, setShown] = useState<{ current: Date; previous: Date | null }>({ current: moment, previous: null })

  if (shown.current.getTime() !== time) {
    setShown({ current: moment, previous: animate ? shown.current : null })
  }

  return (
    <div className={`relative aspect-square ${className}`}>
      {shown.previous && (
        <div className="pointer-events-none absolute inset-0">
          <MoonDisc moment={shown.previous} className="size-full" />
        </div>
      )}
      {animate && shown.previous ? (
        <m.div
          key={time}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.26, ease: 'easeOut' }}
          onAnimationComplete={() =>
            setShown((latest) => (latest.current.getTime() === time ? { ...latest, previous: null } : latest))
          }
          className="relative size-full"
        >
          <MoonDisc moment={moment} className="size-full" />
        </m.div>
      ) : (
        <MoonDisc moment={moment} className="size-full" />
      )}
    </div>
  )
}

interface ComparisonMetricProps {
  label: string
  diff: string
  values: readonly [string, string]
  ratios: readonly [number, number]
  rawValues: readonly [number, number]
  min: number
  max: number
  scale: readonly [string, string]
  animate: boolean
}

function ComparisonMetric({
  label,
  diff,
  values,
  ratios,
  rawValues,
  min,
  max,
  scale,
  animate,
}: ComparisonMetricProps) {
  return (
    <div className="py-3.5 pocket:py-2.5">
      <div className="mb-2 flex pocket:mb-1 items-baseline justify-between gap-2">
        <span className="text-xs font-medium text-secondary">{label}</span>
        <span className="text-xs text-primary">{diff}</span>
      </div>
      <div className="grid grid-cols-2 gap-4 sm:gap-6">
        {[0, 1].map((index) => (
          <div key={index} className="min-w-0">
            <div className="mb-1.5 truncate type-stat text-sm text-highlight">{values[index]}</div>
            <div
              role="meter"
              aria-label={`${index === 0 ? 'First' : 'Second'} Moon ${label.toLowerCase()}`}
              aria-valuemin={min}
              aria-valuemax={max}
              aria-valuenow={Number(rawValues[index]!.toFixed(1))}
              aria-valuetext={values[index]}
              className="h-1.5 w-full overflow-hidden rounded-full bg-elevated"
            >
              <div
                style={{ width: `${Math.max(ratios[index]! * 100, 1.5)}%` }}
                className={`h-full rounded-full bg-primary ${animate ? 'transition-[width] duration-300 ease-out' : ''}`}
              />
            </div>
          </div>
        ))}
      </div>
      <div aria-hidden="true" className="mt-1.5 flex justify-between text-2xs text-secondary/75 pocket:portrait:hidden">
        <span>{scale[0]}</span>
        <span>{scale[1]}</span>
      </div>
    </div>
  )
}
