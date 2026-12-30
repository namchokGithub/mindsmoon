import { useEffect, useRef, useState } from 'react'
import { MAX_YEAR, MIN_YEAR } from '../astronomy/calendar-date'
import { getYearEvents, type EventKind, type LunarEvent } from '../astronomy/events'
import { describeEvent, formatDistance, formatInstantTime, MONTH_NAMES, toBuddhistYear } from '../format'
import { IconButton, ICONS, TextButton } from './controls'
import { EventMark } from './EventMark'
import { Sheet } from './Sheet'

const FILTERS: readonly { text: string; kinds: readonly EventKind[] }[] = [
  { text: 'Phases', kinds: ['new-moon', 'first-quarter', 'full-moon', 'last-quarter'] },
  { text: 'Eclipses', kinds: ['lunar-eclipse'] },
  { text: 'Super and micro', kinds: ['supermoon', 'micromoon'] },
  { text: 'Perigee and apogee', kinds: ['perigee', 'apogee'] },
]

interface EventsSheetProps {
  moment: Date
  thai: boolean
  onMoment: (moment: Date) => void
  onClose: () => void
}

export function EventsSheet({ moment, thai, onMoment, onClose }: EventsSheetProps) {
  const [year, setYear] = useState(moment.getFullYear())
  /** Empty shows everything. */
  const [filter, setFilter] = useState<string | null>(null)
  const list = useRef<HTMLOListElement>(null)
  const kinds = FILTERS.find(({ text }) => text === filter)?.kinds
  const events = getYearEvents(year).all.filter((event) => !kinds || kinds.includes(event.kind))
  /** The event being shown, or the next one. */
  const nearest = events.find((event) => event.time >= moment)

  useEffect(() => {
    list.current?.querySelector('[data-nearest]')?.scrollIntoView({ block: 'center' })
    // Only when the list opens or changes year, so choosing an event does not move the list.
  }, [year])

  return (
    <Sheet title="Lunar events" onClose={onClose}>
      <div className="sticky top-0 z-10 -mx-5 bg-surface px-3 pb-2">
        <div className="flex items-center">
          <IconButton label="Previous year" icon={ICONS.previous} disabled={year === MIN_YEAR} onClick={() => setYear(year - 1)} />
          <p aria-live="polite" className="w-16 text-center font-medium tabular-nums">
            {thai ? toBuddhistYear({ year, month: 1 }) : year}
          </p>
          <IconButton label="Next year" icon={ICONS.next} disabled={year === MAX_YEAR} onClick={() => setYear(year + 1)} />
        </div>
        <div role="group" aria-label="Show" className="flex flex-wrap">
          {FILTERS.map(({ text }) => (
            <TextButton key={text} pressed={filter === text} onClick={() => setFilter(filter === text ? null : text)}>
              {text}
            </TextButton>
          ))}
        </div>
      </div>
      <p className="mb-3 text-xs text-secondary">
        All times are calculated, for past dates too. None is a record of an observation.
      </p>
      {events.length === 0 && <p className="py-6 text-sm text-primary">No such events in this year.</p>}
      <ol ref={list} className="relative">
        {/* The line that the marks sit on. */}
        <span aria-hidden="true" className="absolute top-3 bottom-3 left-[5.25rem] w-px bg-border" />
        {events.map((event, i) => {
          const month = event.time.getMonth()
          const shown = event.time.getTime() === moment.getTime()
          return (
            <li key={`${event.kind}-${event.time.getTime()}`} data-nearest={event === nearest || undefined}>
              {events[i - 1]?.time.getMonth() !== month && (
                <h3 className="pt-3 pb-1 text-sm font-medium text-highlight">{MONTH_NAMES[month]}</h3>
              )}
              <button
                type="button"
                aria-current={shown || undefined}
                onClick={() => onMoment(event.time)}
                className={`relative -mx-2 flex min-h-10 w-[calc(100%+1rem)] items-center rounded-lg px-2 text-left text-sm tabular-nums transition-colors hover:bg-elevated ${shown ? 'ring-2 ring-accent' : ''}`}
              >
                <time dateTime={event.time.toISOString()} className="flex w-[4.625rem] shrink-0 gap-2">
                  <span className="w-5 text-right">{event.time.getDate()}</span>
                  <span className="text-secondary">{formatInstantTime(event.time)}</span>
                </time>
                <span className="mr-3 grid size-5 shrink-0 place-items-center rounded-full bg-surface">
                  <EventMark kind={event.kind} className="size-3 text-primary" />
                </span>
                {describeEvent(event)}
                <EventNote event={event} />
              </button>
            </li>
          )
        })}
      </ol>
      <div className="mt-5 grid gap-2 border-t border-border pt-4 text-xs text-secondary">
        <p>
          A supermoon is a full moon in the nearest 10% of the Moon’s distance range on that orbit, between perigee and
          apogee. This follows Richard Nolle’s 90% rule as Fred Espenak applies it. A micromoon is the reverse, in the
          farthest 10%. Astronomy has no official definition of either, so other lists can differ.
        </p>
        <p>An eclipse time is its deepest moment. It can only be seen where the Moon is up.</p>
      </div>
    </Sheet>
  )
}

function EventNote({ event }: { event: LunarEvent }) {
  if (!('distanceKm' in event)) return null
  return <span className="ml-auto pl-2 text-secondary">{formatDistance(event.distanceKm)}</span>
}
