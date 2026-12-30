import type { ReactNode } from 'react'
import { addDays, isSameDate, MAX_DATE, MIN_DATE, type CalendarDate } from '../astronomy/calendar-date'
import type { DayPhase, MoonDetails } from '../astronomy/moon'
import {
  formatDate,
  formatDistance,
  formatIllumination,
  formatInstantDate,
  formatInstantTime,
  formatWeekday,
} from '../format'
import { IconButton, ICONS } from './controls'

interface LunarInfoProps {
  phase: DayPhase
  details: MoonDetails
  onSelect: (date: CalendarDate) => void
}

export function LunarInfo({ phase, details, onSelect }: LunarInfoProps) {
  const { date } = phase
  return (
    <section aria-label="Lunar information" className="relative rounded-2xl bg-background/85 lg:-mx-4 lg:px-4 lg:py-2 [grid-area:info] lg:self-center">
      <div className="flex h-9 items-center">
        <p className="w-24 text-sm text-secondary">{formatWeekday(date)}</p>
        <IconButton
          label="Previous day"
          icon={ICONS.previous}
          disabled={isSameDate(date, MIN_DATE)}
          onClick={() => onSelect(addDays(date, -1))}
        />
        <IconButton
          label="Next day"
          icon={ICONS.next}
          disabled={isSameDate(date, MAX_DATE)}
          onClick={() => onSelect(addDays(date, 1))}
        />
      </div>
      <div aria-live="polite">
        <h2 className="text-[1.75rem] leading-tight font-medium tracking-tight whitespace-nowrap">{formatDate(date)}</h2>
        <p className="mt-1 text-lg text-primary">{phase.name}</p>
      </div>
      <dl className="mt-3 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm tabular-nums">
        <Fact term="Illumination">{formatIllumination(phase.illumination)}</Fact>
        <Fact term="Moon age">{details.ageDays.toFixed(1)} days</Fact>
        <Fact term="Distance">{formatDistance(details.distanceKm)}</Fact>
        <Fact term="Next full moon">
          <Instant value={details.nextFullMoon} />
        </Fact>
        <Fact term="Next new moon">
          <Instant value={details.nextNewMoon} />
        </Fact>
      </dl>
      <p className="mt-3 text-xs text-secondary">
        Calculated for noon, {Intl.DateTimeFormat().resolvedOptions().timeZone.replaceAll('_', ' ')} time
      </p>
    </section>
  )
}

function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-secondary">{term}</dt>
      <dd>{children}</dd>
    </>
  )
}

function Instant({ value }: { value: Date }) {
  return (
    <time dateTime={value.toISOString()}>
      {formatInstantDate(value)} <span className="text-secondary">{formatInstantTime(value)}</span>
    </time>
  )
}
