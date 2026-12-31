import * as m from 'motion/react-m'
import { useEffect, useId, useMemo, useRef, useState, useTransition, type ReactNode } from 'react'
import { MAX_YEAR, MIN_YEAR, toCalendarDate } from '../astronomy/calendar-date'
import { getYearEvents, type EventKind, type LunarEvent } from '../astronomy/events'
import { getMoonState } from '../astronomy/moon'
import { localTimeZone } from '../astronomy/time-zone'
import {
  describeEvent,
  formatDate,
  formatDistance,
  formatIllumination,
  formatInstantTime,
  formatTimeZone,
  MONTH_NAMES,
  toBuddhistYear,
} from '../format'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS, TextButton } from './controls'
import { EventMark } from './EventMark'
import { Picker } from './Picker'
import { Sheet } from './Sheet'

type CategoryId = 'phases' | 'eclipses' | 'super-micro' | 'orbit'

interface CategorySpec {
  readonly id: CategoryId
  readonly label: string
  readonly emptyLabel: string
  readonly iconKind: EventKind
  readonly accent: string
  readonly kinds: readonly EventKind[]
}

const CATEGORIES: readonly CategorySpec[] = [
  {
    id: 'phases',
    label: 'Phases',
    emptyLabel: 'principal phases',
    iconKind: 'first-quarter',
    accent: '#C8CDD5',
    kinds: ['new-moon', 'first-quarter', 'full-moon', 'last-quarter'],
  },
  {
    id: 'eclipses',
    label: 'Eclipses',
    emptyLabel: 'lunar eclipses',
    iconKind: 'lunar-eclipse',
    accent: '#C98282',
    kinds: ['lunar-eclipse'],
  },
  {
    id: 'super-micro',
    label: 'Super / Micro',
    emptyLabel: 'supermoons or micromoons',
    iconKind: 'supermoon',
    accent: '#DCC38C',
    kinds: ['supermoon', 'micromoon'],
  },
  {
    id: 'orbit',
    label: 'Orbit',
    emptyLabel: 'orbital apsides',
    iconKind: 'perigee',
    accent: '#8BA8C7',
    kinds: ['perigee', 'apogee'],
  },
]

/** Subtle, desaturated event-specific accents harmonized with Lunar Silver / Deep Space. */
const EVENT_COLORS: Record<EventKind, string> = {
  'new-moon': '#C8CDD5',
  'first-quarter': '#C8CDD5',
  'full-moon': '#C8CDD5',
  'last-quarter': '#C8CDD5',
  'lunar-eclipse': '#C98282',
  supermoon: '#DCC38C',
  micromoon: '#A6A1C5',
  perigee: '#8BA8C7',
  apogee: '#8BA8C7',
}

function eventContextNote(event: LunarEvent): string {
  switch (event.kind) {
    case 'new-moon':
      return 'The Moon lies between Earth and the Sun, turning its unlit side toward Earth.'
    case 'first-quarter':
      return 'The Moon has completed a quarter of its orbit since new moon; the eastern half is lit.'
    case 'full-moon':
      return 'Earth sits between the Sun and the Moon, illuminating the near side fully.'
    case 'last-quarter':
      return 'Three-quarters through the lunar cycle; the western half of the Moon is lit.'
    case 'lunar-eclipse':
      return 'Time marks the deepest moment of the eclipse. Visible only where the Moon is above the horizon.'
    case 'supermoon':
      return 'A full moon within the nearest 10% of the distance range between its neighbouring perigee and apogee.'
    case 'micromoon':
      return 'A full moon within the farthest 10% of the distance range between its neighbouring perigee and apogee.'
    case 'perigee':
      return 'Closest point to Earth along the Moon’s elliptical orbit during this revolution.'
    case 'apogee':
      return 'Farthest point from Earth along the Moon’s elliptical orbit during this revolution.'
  }
}

interface EventsSheetProps {
  moment: Date
  thai: boolean
  onMoment: (moment: Date) => void
  onClose: () => void
}

export function EventsSheet({ moment, thai, onMoment, onClose }: EventsSheetProps) {
  const [year, setYear] = useState(moment.getFullYear())
  /** Null shows all categories. */
  const [category, setCategory] = useState<CategoryId | null>(null)
  const [expandedKey, setExpandedKey] = useState<string | null>(null)
  const [isPending, startTransition] = useTransition()
  const scroller = useRef<HTMLDivElement>(null)
  const animate = !useReducedMotion()

  const timeZone = localTimeZone()
  const shortZone = formatTimeZone(timeZone.split('/').at(-1) ?? timeZone)

  const yearOptions = useMemo(
    () =>
      Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => {
        const y = MIN_YEAR + i
        return { value: y, text: String(thai ? toBuddhistYear({ year: y, month: 12 }) : y) }
      }),
    [thai],
  )

  const activeCategory = CATEGORIES.find((c) => c.id === category) ?? null
  const allYearEvents = useMemo(() => getYearEvents(year).all, [year])
  const events = useMemo(
    () => (activeCategory ? allYearEvents.filter((e) => activeCategory.kinds.includes(e.kind)) : allYearEvents),
    [allYearEvents, activeCategory],
  )

  const monthGroups = useMemo(() => {
    const groups: { month: number; items: LunarEvent[] }[] = []
    for (const event of events) {
      const month = event.time.getMonth()
      const last = groups.at(-1)
      if (last && last.month === month) last.items.push(event)
      else groups.push({ month, items: [event] })
    }
    return groups
  }, [events])

  /** Highlights the next upcoming event from now when in the timeline, or nearest from the viewed moment. */
  const nowMs = useMemo(() => Date.now(), [])
  const nextUpcoming = useMemo(() => {
    const futureFromNow = events.find((e) => e.time.getTime() >= nowMs)
    return futureFromNow ?? null
  }, [events, nowMs])
  const scrollTarget = useMemo(() => events.find((e) => e.time >= moment) ?? nextUpcoming, [events, moment, nextUpcoming])

  useEffect(() => {
    scroller.current?.querySelector('[data-nearest]')?.scrollIntoView({ block: 'center' })
    // Only when opening or changing year, so selecting or expanding an event does not jump the list.
  }, [year])

  const selectYear = (nextYear: number) => {
    setExpandedKey(null)
    startTransition(() => setYear(nextYear))
  }

  const toggleCategory = (id: CategoryId) => {
    setExpandedKey(null)
    setCategory((current) => (current === id ? null : id))
  }

  // Until 1941 the Buddhist year changed in April. The list goes by the one that most of the year has.
  const displayYear = thai ? toBuddhistYear({ year, month: 12 }) : year

  return (
    <Sheet title="Lunar events" scroll={false} snaps={[0.72, 0.94]} onClose={onClose}>
      {/* Fixed header & single-row icon segmented control */}
      <div className="shrink-0 border-b border-border/60 bg-surface px-5 pt-1 pb-3 pocket:pb-2">
        <div className="relative flex items-center justify-between gap-2">
          <div className="flex items-center gap-0.5">
            <IconButton
              label="Previous year"
              icon={ICONS.previous}
              disabled={year === MIN_YEAR}
              onClick={() => selectYear(year - 1)}
            />
            <Picker
              label={thai ? 'Year, Buddhist Era' : 'Year'}
              columns={5}
              value={year}
              options={yearOptions}
              onChange={selectYear}
            />
            <IconButton
              label="Next year"
              icon={ICONS.next}
              disabled={year === MAX_YEAR}
              onClick={() => selectYear(year + 1)}
            />
          </div>
          <span
            aria-label={`Times shown in ${formatTimeZone(timeZone)}`}
            className="min-w-0 truncate text-xs text-secondary"
          >
            {shortZone}
          </span>
        </div>

        <div
          role="group"
          aria-label="Filter event category"
          className="mt-2.5 grid grid-cols-4 gap-1 pocket:mt-1 rounded-xl bg-background/60 p-1"
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.id
            return (
              <button
                key={cat.id}
                type="button"
                aria-pressed={active}
                onClick={() => toggleCategory(cat.id)}
                className={`flex min-w-0 flex-col items-center justify-center gap-1 rounded-lg px-1 py-1.5 text-2xs font-medium pocket:min-h-12 pocket:justify-start transition-colors ${
                  active
                    ? 'bg-elevated text-highlight ring-1 ring-accent'
                    : 'text-secondary hover:bg-elevated/50 hover:text-highlight'
                }`}
              >
                <span style={{ color: active ? cat.accent : undefined }}>
                  <EventMark kind={cat.iconKind} className="size-3.5" />
                </span>
                <span className="max-w-full leading-tight">{cat.label}</span>
              </button>
            )
          })}
        </div>
        {/* A phone shows few rows at once, so it says that some are left out. */}
        {activeCategory && (
          <div role="status" className="hidden items-center justify-between pl-1 text-xs text-secondary pocket:flex">
            <span>
              Only {activeCategory.emptyLabel}, {events.length} in {displayYear}
            </span>
            <TextButton onClick={() => setCategory(null)}>Clear</TextButton>
          </div>
        )}
      </div>

      {/* Scrollable timeline body */}
      <div
        ref={scroller}
        aria-busy={isPending}
        className={`min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pb-safe transition-opacity duration-150 ${
          isPending ? 'opacity-60' : 'opacity-100'
        }`}
      >
        {events.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-14 text-center">
            {activeCategory && (
              <span
                style={{ color: activeCategory.accent }}
                className="mb-3 grid size-10 place-items-center rounded-full bg-elevated/70"
              >
                <EventMark kind={activeCategory.iconKind} className="size-5" />
              </span>
            )}
            <p className="text-sm font-medium text-highlight">
              No {activeCategory ? activeCategory.emptyLabel : 'events'} in {displayYear}.
            </p>
            {activeCategory && (
              <button
                type="button"
                onClick={() => setCategory(null)}
                className="mt-3 rounded-full border border-border bg-elevated/50 px-3.5 py-1.5 pocket:min-h-11 text-xs font-medium text-highlight transition-colors hover:bg-elevated"
              >
                Show all events
              </button>
            )}
          </div>
        ) : (
          <m.div
            key={`${year}-${category ?? 'all'}`}
            initial={animate ? { opacity: 0 } : false}
            animate={{ opacity: 1 }}
            transition={{ duration: 0.16 }}
          >
            {monthGroups.map(({ month, items }) => (
              <section key={month} aria-label={MONTH_NAMES[month]}>
                <header className="sticky top-0 z-10 -mx-5 flex items-baseline justify-between border-b border-border/40 bg-surface/95 px-5 py-2 backdrop-blur-xs pocket:py-1.5">
                  <h3 className="type-overline">
                    {MONTH_NAMES[month]}
                  </h3>
                  <span className="text-2xs text-secondary/75">{items.length}</span>
                </header>

                <ol className="relative py-1">
                  {/* Continuous vertical celestial timeline rail */}
                  <span
                    aria-hidden="true"
                    className="pointer-events-none absolute top-2 bottom-2 left-[5.125rem] w-px bg-border/70"
                  />
                  {items.map((event) => {
                    const key = `${event.kind}-${event.time.getTime()}`
                    const isExpanded = expandedKey === key
                    const isShown = event.time.getTime() === moment.getTime()
                    const isUpcoming = event === nextUpcoming
                    const isNearest = event === scrollTarget
                    return (
                      <EventRow
                        key={key}
                        event={event}
                        expanded={isExpanded}
                        shown={isShown}
                        upcoming={isUpcoming}
                        nearest={isNearest}
                        animate={animate}
                        onToggle={() => setExpandedKey((current) => (current === key ? null : key))}
                        onView={() => onMoment(event.time)}
                      />
                    )
                  })}
                </ol>
              </section>
            ))}
          </m.div>
        )}

        {/* Contextual collapsible scientific notes & disclaimers */}
        <div className="mt-6 space-y-1 border-t border-border/60 pt-3">
          <InfoDisclosure title="Calculated times & accuracy">
            All times are calculated predictions, for past dates too, shown in {formatTimeZone(timeZone)}. None is a
            record of an observation.
          </InfoDisclosure>
          <InfoDisclosure title="Supermoon & micromoon definition">
            A supermoon is a full moon in the nearest 10% of the Moon’s distance range on that orbit, between perigee
            and apogee. This follows Richard Nolle’s 90% rule as Fred Espenak applies it. A micromoon is the reverse,
            in the farthest 10%. Astronomy has no official definition of either, so other lists can differ.
          </InfoDisclosure>
          <InfoDisclosure title="Lunar eclipse visibility">
            An eclipse time marks its deepest moment (greatest eclipse). It can only be seen from places where the Moon
            is above the horizon at that time.
          </InfoDisclosure>
        </div>
      </div>
    </Sheet>
  )
}

interface EventRowProps {
  event: LunarEvent
  expanded: boolean
  shown: boolean
  upcoming: boolean
  nearest: boolean
  animate: boolean
  onToggle: () => void
  onView: () => void
}

function EventRow({ event, expanded, shown, upcoming, nearest, animate, onToggle, onView }: EventRowProps) {
  const panelId = useId()
  const color = EVENT_COLORS[event.kind]

  return (
    <li data-nearest={nearest || undefined} className="relative">
      <button
        type="button"
        aria-expanded={expanded}
        aria-controls={panelId}
        aria-current={shown ? 'time' : undefined}
        onClick={onToggle}
        className={`relative -mx-2 flex min-h-11 w-[calc(100%+1rem)] items-center rounded-lg px-2 py-1.5 text-left text-sm transition-colors hover:bg-elevated/70 ${
          shown ? 'bg-elevated/70 ring-1 ring-accent' : expanded ? 'bg-elevated/45' : ''
        }`}
      >
        <time dateTime={event.time.toISOString()} className="flex w-[4.5rem] shrink-0 items-baseline gap-2">
          <span className="w-5 text-right font-medium text-highlight">{event.time.getDate()}</span>
          <span className="text-xs text-secondary">{formatInstantTime(event.time)}</span>
        </time>

        <span
          style={{ color }}
          className={`relative z-1 mr-3 grid size-5 shrink-0 place-items-center rounded-full bg-surface ${
            upcoming ? 'ring-1 ring-current' : ''
          }`}
        >
          <EventMark kind={event.kind} className="size-3" />
        </span>

        <span className="flex min-w-0 flex-1 items-center gap-2">
          <span className="truncate font-medium text-highlight">{describeEvent(event)}</span>
          {upcoming && (
            <span className="shrink-0 rounded-full bg-elevated px-1.5 py-0.5 text-2xs font-medium text-primary">
              Next
            </span>
          )}
        </span>

        {'distanceKm' in event && (
          <span className="ml-2 shrink-0 text-xs text-secondary max-[22.5rem]:hidden">{formatDistance(event.distanceKm)}</span>
        )}

        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`ml-2 size-3.5 shrink-0 fill-none stroke-secondary transition-transform ${
            expanded ? 'rotate-180' : ''
          }`}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>

      {expanded && <ExpandedEventDetail id={panelId} event={event} shown={shown} animate={animate} onView={onView} />}
    </li>
  )
}

function ExpandedEventDetail({
  id,
  event,
  shown,
  animate,
  onView,
}: {
  id: string
  event: LunarEvent
  shown: boolean
  animate: boolean
  onView: () => void
}) {
  const state = useMemo(() => getMoonState(event.time), [event.time])
  const dateLabel = formatDate(toCalendarDate(event.time))
  const distanceKm = 'distanceKm' in event ? event.distanceKm : state.distanceKm

  return (
    <m.div
      id={id}
      initial={animate ? { opacity: 0, y: -4 } : false}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.16, ease: 'easeOut' }}
      className="pt-1 pr-1 pb-3 pl-[6.25rem] pocket:relative pocket:bg-surface pocket:pl-0"
    >
      <p className="text-xs leading-relaxed text-secondary">{eventContextNote(event)}</p>

      <dl className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="type-label">Illumination</dt>
          <dd className="mt-0.5 type-stat text-highlight">{formatIllumination(state.illumination)}</dd>
        </div>
        <div>
          <dt className="type-label">Moon age</dt>
          <dd className="mt-0.5 type-stat text-highlight">{state.ageDays.toFixed(1)} d</dd>
        </div>
        <div>
          <dt className="type-label">Distance</dt>
          <dd className="mt-0.5 type-stat text-highlight">{formatDistance(distanceKm)}</dd>
        </div>
      </dl>

      <div className="mt-3 flex items-center justify-between gap-2">
        <span className="truncate text-2xs text-secondary">
          {dateLabel} · {formatInstantTime(event.time)}
        </span>
        <button
          type="button"
          onClick={onView}
          className={`shrink-0 rounded-full px-3 py-1.5 text-xs pocket:min-h-11 pocket:px-4 font-medium transition-colors ${
            shown
              ? 'border border-border bg-elevated/60 text-primary'
              : 'bg-highlight text-background hover:bg-primary'
          }`}
        >
          {shown ? 'Viewing this Moon' : 'View this Moon'}
        </button>
      </div>
    </m.div>
  )
}

function InfoDisclosure({ title, children }: { title: string; children: ReactNode }) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <div>
      <button
        type="button"
        aria-expanded={open}
        aria-controls={id}
        onClick={() => setOpen((was) => !was)}
        className="flex w-full items-center justify-between gap-2 rounded-lg py-1.5 text-left text-xs pocket:min-h-11 font-medium text-secondary transition-colors hover:text-highlight"
      >
        <span>{title}</span>
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`size-3 shrink-0 fill-none stroke-current transition-transform ${open ? 'rotate-180' : ''}`}
          strokeWidth="1.75"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <p id={id} className="pb-2 text-xs leading-relaxed text-secondary">
          {children}
        </p>
      )}
    </div>
  )
}
