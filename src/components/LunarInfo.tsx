import { useId, useState } from 'react'
import { addDays, isSameDate, MAX_DATE, MIN_DATE, type CalendarDate } from '../astronomy/calendar-date'
import { getYearEvents } from '../astronomy/events'
import type { DayPhase, MoonState } from '../astronomy/moon'
import {
  describeEvent,
  formatDate,
  formatDistance,
  formatIllumination,
  formatInstantTime,
  formatTimeZone,
  formatWeekday,
} from '../format'
import type { Place } from '../places'
import { IconButton, ICONS, TextButton } from './controls'
import { EventMark } from './EventMark'
import { Fact, Facts, Instant } from './Fact'
import { SkyFacts } from './SkyFacts'
import { ThaiFacts } from './ThaiFacts'

interface LunarInfoProps {
  moment: Date
  phase: DayPhase
  state: MoonState
  timeZone: string
  thai: boolean
  playing: boolean
  place: Place | null
  onSelect: (date: CalendarDate) => void
  onMoment: (moment: Date) => void
  onChoosePlace: () => void
}

export function LunarInfo(props: LunarInfoProps) {
  const { moment, phase, state, timeZone, thai, playing, place, onSelect, onMoment, onChoosePlace } = props
  const { date } = phase
  const events = getYearEvents(date.year).byDay.get(date.month * 100 + date.day) ?? []
  return (
    // The yearly layout has a free column, so there the sky gets its own place in the page grid.
    <div className="[grid-area:info] lg:self-center lg:in-data-[view=year]:contents">
      <section aria-label="Lunar information" className="relative rounded-2xl bg-background/85 lg:-mx-4 lg:px-4 lg:py-2 lg:in-data-[view=year]:[grid-area:info] lg:in-data-[view=year]:self-center">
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
        {/* Playback changes this several times a second, too fast to read out. */}
        <div aria-live={playing ? 'off' : 'polite'}>
          <h2 className="text-[1.75rem] leading-tight font-medium tracking-tight whitespace-nowrap">{formatDate(date)}</h2>
          <p className="mt-1 text-lg text-primary">
            {phase.name} <span className="text-base text-secondary tabular-nums">at {formatInstantTime(moment)}</span>
          </p>
        </div>
        {events.length > 0 && (
          <ul aria-label="Events on this day" className="mt-2 -ml-2">
            {events.map((event) => (
              <li key={event.kind}>
                <button
                  type="button"
                  onClick={() => onMoment(event.time)}
                  className="flex h-8 w-full items-center gap-2 rounded-lg px-2 text-sm text-primary tabular-nums transition-colors hover:bg-elevated hover:text-highlight"
                >
                  <EventMark kind={event.kind} className="size-3" />
                  {describeEvent(event)}
                  <span className="ml-auto text-secondary">{formatInstantTime(event.time)}</span>
                </button>
              </li>
            ))}
          </ul>
        )}
        <div className="mt-3">
          <Facts>
            <Fact term="Illumination">{formatIllumination(state.illumination)}</Fact>
            <Fact term="Moon age">{state.ageDays.toFixed(1)} days</Fact>
            <Fact term="Distance">{formatDistance(state.distanceKm)}</Fact>
            <Fact term="Next full moon">
              <Instant value={state.nextFullMoon} />
            </Fact>
            <Fact term="Next new moon">
              <Instant value={state.nextNewMoon} />
            </Fact>
            {thai && <ThaiFacts date={date} />}
          </Facts>
        </div>
        <p className="mt-3 text-xs text-secondary">Times in {formatTimeZone(timeZone)}</p>
      </section>
      <Sky key={timeZone} place={place} date={date} moment={moment} onChoosePlace={onChoosePlace} />
    </div>
  )
}

interface SkyProps {
  place: Place | null
  date: CalendarDate
  moment: Date
  onChoosePlace: () => void
}

function Sky({ place, date, moment, onChoosePlace }: SkyProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <section aria-label="Local sky" className="relative rounded-2xl bg-background/85 lg:-mx-4 lg:px-4 lg:py-2 max-lg:mt-2 lg:in-data-[view=year]:[grid-area:sky] lg:in-data-[view=year]:self-center">
      <div className="-ml-2 flex items-center justify-between">
        {place && (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={open ? id : undefined}
            onClick={() => setOpen(!open)}
            className="flex h-9 min-w-0 items-center gap-2 rounded-lg px-2 text-sm font-medium transition-colors hover:bg-elevated"
          >
            <svg
              viewBox="0 0 16 16"
              aria-hidden="true"
              className={`size-3 shrink-0 fill-none stroke-secondary transition-transform ${open ? 'rotate-90' : ''}`}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
            >
              <path d={ICONS.next} />
            </svg>
            <span className="truncate">Sky from {place.name}</span>
          </button>
        )}
        <TextButton onClick={onChoosePlace}>{place ? 'Change' : 'Choose a place for moonrise and moonset'}</TextButton>
      </div>
      {place && open && (
        <div id={id} className="py-2">
          <SkyFacts place={place} date={date} moment={moment} />
        </div>
      )}
    </section>
  )
}
