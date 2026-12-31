import { AnimatePresence } from 'motion/react'
import * as m from 'motion/react-m'
import { useId, useMemo, useState, type ReactNode } from 'react'
import {
  addDays,
  compareDates,
  isSameDate,
  MAX_DATE,
  MIN_DATE,
  toCalendarDate,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { getLunarCycle, type CyclePhase } from '../astronomy/cycle'
import { getYearEvents, type EventKind, type LunarEvent } from '../astronomy/events'
import type { DayPhase, MoonState } from '../astronomy/moon'
import {
  describeEvent,
  formatDate,
  formatDistance,
  formatIllumination,
  formatInstantDate,
  formatInstantTime,
  formatTimeZone,
  formatWeekday,
} from '../format'
import type { Place } from '../places'
import { Icon, IconButton, ICONS, TextButton } from './controls'
import { EventMark } from './EventMark'
import { Facts, Instant } from './Fact'
import { MoonIcon } from './MoonIcon'
import { SelectionRing } from './SelectionRing'
import { SkyFacts } from './SkyFacts'
import { ThaiFacts } from './ThaiFacts'
import { useGlide, useLapGlide } from './use-glide'

interface LunarInfoProps {
  moment: Date
  phase: DayPhase
  state: MoonState
  timeZone: string
  thai: boolean
  /** Seconds between playback steps, or zero while paused. */
  glideSeconds: number
  place: Place | null
  /** The open dock of a phone covers it. */
  hidden: boolean
  onSelect: (date: CalendarDate) => void
  onMoment: (moment: Date) => void
  onChoosePlace: () => void
  onCycle: () => void
  /** What another mode shows in place of the usual facts. */
  detail: ReactNode
}

const PRINCIPAL_KINDS: ReadonlySet<EventKind> = new Set([
  'new-moon',
  'first-quarter',
  'full-moon',
  'last-quarter',
])

const isInSupportedRange = (instant: Date): boolean => {
  const d = toCalendarDate(instant)
  return compareDates(d, MIN_DATE) >= 0 && compareDates(d, MAX_DATE) <= 0
}

/** The second panel, which moves to the free column of the yearly layout. */
const SECOND =
  'relative rounded-2xl bg-background/85 lg:-mx-4 lg:px-4 lg:py-2 lg:in-data-[view=year]:[grid-area:sky] lg:in-data-[view=year]:max-h-[max(17rem,calc(100dvh-33.5rem))] lg:in-data-[view=year]:self-center lg:in-data-[view=year]:overflow-y-auto'

export function LunarInfo(props: LunarInfoProps) {
  const { moment, phase, state, timeZone, thai, glideSeconds, place, hidden, onSelect, onMoment, onChoosePlace, onCycle, detail } =
    props
  const { date } = phase
  const dayEvents = getYearEvents(date.year).byDay.get(date.month * 100 + date.day) ?? []

  // Separate the principal phase event matching today's phase name to avoid repeating the same label twice.
  const exactPhaseEvent = dayEvents.find((e) => PRINCIPAL_KINDS.has(e.kind) && describeEvent(e) === phase.name) ?? null
  const otherEvents = dayEvents.filter((e) => e !== exactPhaseEvent)

  const upcoming = useMemo(
    () =>
      [
        { kind: 'full-moon' as const, label: 'Full moon', time: state.nextFullMoon },
        { kind: 'new-moon' as const, label: 'New moon', time: state.nextNewMoon },
      ].sort((a, b) => a.time.getTime() - b.time.getTime()),
    [state.nextFullMoon, state.nextNewMoon],
  )

  const cycle = useMemo(() => getLunarCycle(moment), [moment])
  const cycleSpan = cycle.end.getTime() - cycle.start.getTime()
  const cycleProgress = cycleSpan > 0 ? Math.min(Math.max((moment.getTime() - cycle.start.getTime()) / cycleSpan, 0), 1) : 0
  const phaseIndex = cycle.phases.findIndex(({ name }) => name === phase.name)
  const [hoveredPhase, setHoveredPhase] = useState<CyclePhase | null>(null)

  const isExactPhaseMoment = exactPhaseEvent !== null && exactPhaseEvent.time.getTime() === moment.getTime()
  const illuminationPercent = Math.min(Math.max(state.illumination * 100, 0), 100)

  return (
    // The yearly layout has a free column, so there the sky gets its own place in the page grid.
    <div inert={hidden} className="[grid-area:info] pocket:-mx-4 pocket:overflow-x-hidden pocket:overflow-y-auto pocket:overscroll-contain pocket:px-4 pocket:pt-1 pocket:pb-6 lg:-mx-4 lg:max-h-[calc(100dvh-8rem)] lg:self-center lg:overflow-x-hidden lg:overflow-y-auto lg:px-4 lg:pt-7 lg:in-data-[view=year]:contents">
      <section
        aria-label="Lunar information"
        className="reveal relative rounded-2xl bg-background/85 [--reveal-delay:1s] lg:-mx-4 lg:px-4 lg:py-2 lg:in-data-[view=year]:[grid-area:info] lg:in-data-[view=year]:self-center"
      >
        {/* Top bar: weekday on left, prev/next day controls on top-right */}
        <div className="flex h-9 items-center justify-between gap-2 pocket:h-11">
          <p className="type-overline truncate">{formatWeekday(date)}</p>
          <div className="-mr-2 flex items-center">
            <IconButton
              label="Previous day"
              icon={ICONS.previous}
              disabled={isSameDate(date, MIN_DATE)}
              onClick={() => onSelect(addDays(date, -1))}
            />
            <IconButton
              label="Next day"
              icon={ICONS.next}
              tooltipEnd
              disabled={isSameDate(date, MAX_DATE)}
              onClick={() => onSelect(addDays(date, 1))}
            />
          </div>
        </div>

        {/* Date & phase hierarchy; playback changes too quickly to announce */}
        <div aria-live={glideSeconds ? 'off' : 'polite'}>
          <h2 className="font-display text-hero font-medium whitespace-nowrap text-highlight">{formatDate(date)}</h2>
          <div className="mt-1 flex h-6 items-baseline gap-x-2 whitespace-nowrap">
            <span className="font-display text-base font-medium text-primary">{phase.name}</span>
            {exactPhaseEvent ? (
              <button
                type="button"
                aria-current={isExactPhaseMoment ? 'time' : undefined}
                onClick={() => onMoment(exactPhaseEvent.time)}
                className={`inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs tabular-nums transition-colors pocket:relative pocket:before:absolute pocket:before:inset-x-0 pocket:before:-inset-y-3 ${
                  isExactPhaseMoment
                    ? 'bg-elevated text-highlight ring-1 ring-accent'
                    : 'bg-elevated/60 text-secondary hover:bg-elevated hover:text-highlight'
                }`}
              >
                <EventMark kind={exactPhaseEvent.kind} className="size-2.5" />
                <span>Exact {formatInstantTime(exactPhaseEvent.time)}</span>
              </button>
            ) : (
              <span className="text-xs tabular-nums text-secondary">at {formatInstantTime(moment)}</span>
            )}
          </div>
        </div>

        <DayEvents events={otherEvents} moment={moment} onMoment={onMoment} />

        {!detail && (
          <div className="mt-2 space-y-4">
            {/* Illumination highlight with compact progress bar */}
            <div>
              <div className="flex items-baseline justify-between gap-2">
                <span className="type-label">Illumination</span>
                <span className="type-stat text-lg tabular-nums text-highlight">
                  {formatIllumination(state.illumination)}
                </span>
              </div>
              <div
                role="meter"
                aria-label="Lunar illumination"
                aria-valuemin={0}
                aria-valuemax={100}
                aria-valuenow={Number(illuminationPercent.toFixed(1))}
                aria-valuetext={formatIllumination(state.illumination)}
                className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-elevated"
              >
                <LevelBar share={state.illumination} glideSeconds={glideSeconds} />
              </div>
            </div>

            {/* Two-column astronomical stat grid */}
            <dl className="grid grid-cols-2 gap-3 border-t border-border/60 pt-3 tabular-nums">
              <div className="min-w-0">
                <dt className="type-label">Moon age</dt>
                <dd className="type-stat mt-0.5 text-base text-highlight">{state.ageDays.toFixed(1)} d</dd>
              </div>
              <div className="min-w-0">
                <dt className="type-label">Distance</dt>
                <dd className="type-stat mt-0.5 text-base text-highlight">{formatDistance(state.distanceKm)}</dd>
              </div>
            </dl>

            {/* Thai lunar calendar facts when enabled */}
            {thai && (
              <div className="border-t border-border/60 pt-3">
                <Facts>
                  <ThaiFacts date={date} />
                </Facts>
              </div>
            )}

            {/* Compact interactive 8-phase lunar cycle indicator */}
            <div className="border-t border-border/60 pt-3">
              <div className="flex min-h-4 items-baseline justify-between gap-2">
                <span className={hoveredPhase ? 'min-w-0 truncate text-xs font-medium text-highlight' : 'type-overline'}>
                  {hoveredPhase ? hoveredPhase.name : 'Lunar cycle'}
                </span>
                <span className="shrink-0 text-2xs tabular-nums text-secondary">
                  {hoveredPhase
                    ? `${formatInstantDate(hoveredPhase.time)} · ${formatInstantTime(hoveredPhase.time)}`
                    : `${Math.round(cycleProgress * 100)}%`}
                </span>
              </div>
              <div
                role="group"
                aria-label="Eight phases of this lunar cycle"
                onPointerLeave={() => setHoveredPhase(null)}
                className="relative mt-2 grid grid-cols-8 gap-(--gap) [--gap:0.125rem] pocket:-mx-2 pocket:[--gap:0rem] pocket:max-[23rem]:grid-cols-4 pocket:landscape:max-[44rem]:grid-cols-4"
              >
                {/* First, so that it lies behind the moons. */}
                <SelectionRing
                  column={phaseIndex}
                  row={0}
                  reach={2}
                  glideSeconds={glideSeconds}
                  area="1 / 1 / 2 / 2"
                  // The narrowest windows have two rows of four.
                  className={`rounded-md bg-elevated ring-1 pocket:ring-inset [translate:calc(var(--column)*(100%+var(--gap)))] ${
                    phaseIndex < 4 ? '' : 'pocket:max-[23rem]:[translate:calc((var(--column)-4)*100%)_100%] pocket:landscape:max-[44rem]:[translate:calc((var(--column)-4)*100%)_100%]'
                  }`}
                />
                {cycle.phases.map((item) => {
                  const active = item.name === phase.name
                  const enabled = isInSupportedRange(item.time)
                  return (
                    <button
                      key={item.name}
                      type="button"
                      disabled={!enabled}
                      aria-pressed={active}
                      aria-label={`${item.name}, ${formatInstantDate(item.time)} at ${formatInstantTime(item.time)}`}
                      onPointerEnter={() => setHoveredPhase(item)}
                      onFocus={() => setHoveredPhase(item)}
                      onBlur={() => setHoveredPhase((current) => (current?.name === item.name ? null : current))}
                      onClick={() => onMoment(item.time)}
                      className={`relative grid h-7 place-items-center pocket:h-11 rounded-md transition disabled:cursor-default disabled:opacity-35 ${
                        active
                          ? ''
                          : 'opacity-70 hover:bg-elevated/70 hover:opacity-100'
                      }`}
                    >
                      <MoonIcon illumination={item.illumination} waxing={item.waxing} className="size-4" />
                    </button>
                  )
                })}
              </div>
              <div aria-hidden="true" className="mt-1.5 h-1 w-full overflow-hidden rounded-full bg-elevated">
                <CycleBar share={cycleProgress} cycle={cycle.start.getTime()} glideSeconds={glideSeconds} />
              </div>
              <button
                type="button"
                onClick={onCycle}
                className="mt-2 -mx-2 flex h-8 w-[calc(100%+1rem)] pocket:h-11 items-center justify-between rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight"
              >
                <span>Explore lunar cycle</span>
                <Icon path={ICONS.next} />
              </button>
            </div>

            {/* Upcoming lunar phases sorted chronologically */}
            <div className="border-t border-border/60 pt-3">
              <h3 className="type-overline mb-1.5">Upcoming</h3>
              <ul className="-mx-2 space-y-0.5">
                {upcoming.map((item) => {
                  const enabled = isInSupportedRange(item.time)
                  return (
                    <li key={item.kind}>
                      <button
                        type="button"
                        disabled={!enabled}
                        onClick={() => onMoment(item.time)}
                        className="flex h-8 w-full pocket:h-11 items-center gap-2 rounded-lg px-2 text-xs transition-colors hover:bg-elevated hover:text-highlight disabled:cursor-default disabled:opacity-40"
                      >
                        <EventMark kind={item.kind} className="size-3 shrink-0 text-primary" />
                        <span className="font-medium text-primary">{item.label}</span>
                        <span className="ml-auto shrink-0 tabular-nums text-secondary">
                          <Instant value={item.time} />
                        </span>
                      </button>
                    </li>
                  )
                })}
              </ul>
            </div>
          </div>
        )}

        {detail && (
          <div className="mt-2 -mx-2">
            <button
              type="button"
              onClick={onCycle}
              className="flex h-8 w-full pocket:h-11 items-center justify-between rounded-lg px-2 text-xs font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight"
            >
              <span>Explore lunar cycle</span>
              <Icon path={ICONS.next} />
            </button>
          </div>
        )}

        {/* Clear calculation reference time and timezone */}
        <p className="mt-3 border-t border-border/40 pt-2 text-2xs tabular-nums text-secondary">
          {formatInstantTime(moment)} · {formatTimeZone(timeZone)}
        </p>
      </section>

      {detail ? (
        <section aria-label="Details" className={`reveal [--reveal-delay:1.1s] ${SECOND} max-lg:mt-4 lg:mt-2`}>
          {detail}
        </section>
      ) : (
        <Sky key={timeZone} place={place} date={date} moment={moment} onChoosePlace={onChoosePlace} />
      )}
    </div>
  )
}

interface DayEventsProps {
  events: readonly LunarEvent[]
  moment: Date
  onMoment: (moment: Date) => void
}

/** The other events of the day, in one row that is there on every day, so that nothing below it moves. */
function DayEvents({ events, moment, onMoment }: DayEventsProps) {
  const alone = events.length === 1
  return (
    <div className="relative mt-2 -mx-2 h-8 pocket:h-11">
      <AnimatePresence initial={false}>
        {events.length > 0 && (
          <m.ul
            key={events[0]!.time.getTime()}
            aria-label="Events on this day"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0, pointerEvents: 'none' }}
            transition={{ duration: 0.2 }}
            className="absolute inset-0 flex gap-0.5"
          >
            {events.map((event, i) => {
              const active = event.time.getTime() === moment.getTime()
              const time = formatInstantTime(event.time)
              return (
                <li key={event.kind} className={`min-w-0 ${alone ? 'flex-1' : ''}`}>
                  <button
                    type="button"
                    aria-label={`${describeEvent(event)}, ${time}`}
                    aria-current={active ? 'time' : undefined}
                    onClick={() => onMoment(event.time)}
                    // Several have no room for their times, which then show on hover.
                    className={`${alone ? '' : i ? 'tooltip-end' : 'tooltip'} flex size-full items-center gap-2 rounded-lg px-2 text-xs transition-colors hover:bg-elevated hover:text-highlight ${
                      active ? 'bg-elevated text-highlight ring-1 ring-accent ring-inset' : 'text-primary'
                    }`}
                  >
                    <EventMark kind={event.kind} className="size-3 shrink-0" />
                    <span className="truncate font-medium">{describeEvent(event)}</span>
                    {alone && <span className="ml-auto shrink-0 tabular-nums text-secondary">{time}</span>}
                  </button>
                </li>
              )
            })}
          </m.ul>
        )}
      </AnimatePresence>
    </div>
  )
}

const barWidth = (share: number) => ({ width: `${Math.max(share * 100, 1.5)}%` })

function LevelBar({ share, glideSeconds }: { share: number; glideSeconds: number }) {
  return <div style={barWidth(useGlide(share, glideSeconds))} className="h-full rounded-full bg-primary" />
}

function CycleBar({ share, cycle, glideSeconds }: { share: number; cycle: number; glideSeconds: number }) {
  return <div style={barWidth(useLapGlide(share, cycle, glideSeconds))} className="h-full rounded-full bg-secondary" />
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
    <section aria-label="Observer sky" className={`reveal [--reveal-delay:1.1s] ${SECOND} max-lg:mt-2 lg:mt-2`}>
      <div className="-mx-2 flex items-center justify-between gap-1">
        {place ? (
          <button
            type="button"
            aria-expanded={open}
            aria-controls={id}
            onClick={() => setOpen((was) => !was)}
            className="group flex h-9 min-w-0 flex-1 pocket:h-11 items-center gap-2 rounded-lg px-2 text-left text-xs font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight"
          >
            <span className="shrink-0 text-secondary transition-transform duration-200 group-hover:text-highlight group-aria-expanded:rotate-90 motion-reduce:transition-none">
              <Icon path={ICONS.next} />
            </span>
            <span className="min-w-0 truncate">
              <span className="text-secondary">Observer · </span>
              <span className="text-highlight">{place.name}</span>
            </span>
          </button>
        ) : (
          <TextButton onClick={onChoosePlace}>Set observer location</TextButton>
        )}
        {place && <TextButton onClick={onChoosePlace}>Change</TextButton>}
      </div>
      {place && (
        <div
          id={id}
          className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
            open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
          }`}
        >
          <div className="min-h-0 overflow-hidden">
            <div className="pt-1 pb-2">
              <SkyFacts place={place} date={date} moment={moment} />
            </div>
          </div>
        </div>
      )}
    </section>
  )
}
