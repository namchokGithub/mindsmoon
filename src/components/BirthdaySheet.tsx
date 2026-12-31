import * as m from 'motion/react-m'
import { useMemo, useState } from 'react'
import {
  compareDates,
  localInstant,
  MAX_DATE,
  MIN_DATE,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { getDayPhase, getMoonState, type PhaseName } from '../astronomy/moon'
import { formatDate, formatDistance, formatIllumination, formatWeekday } from '../format'
import { usePocket } from '../use-pocket'
import { useReducedMotion } from '../use-reduced-motion'
import { Icon, ICONS } from './controls'
import { CompareIcon, ShareIcon } from './icons'
import { Facts } from './Fact'
import { MoonDisc } from './MoonDisc'
import { MoonIcon } from './MoonIcon'
import { Sheet } from './Sheet'
import { ThaiFacts } from './ThaiFacts'
import { UnifiedDatePicker } from './UnifiedDatePicker'

const FIRST_BIRTH_YEAR = 1900
const MS_PER_DAY = 86_400_000

/** Brief poetic imagery of each phase's appearance in the sky — purely descriptive, never scientific or astrological. */
const POETIC_PHASE: Record<PhaseName, string> = {
  'New moon': 'A quiet, dark-sky night as a new lunar cycle began.',
  'Waxing crescent': 'A slender silver arc emerging into the evening sky.',
  'First quarter': 'Half-lit in crisp relief, poised halfway to full.',
  'Waxing gibbous': 'Brightening night by night toward full radiance.',
  'Full moon': 'A luminous silver disc shining from dusk until dawn.',
  'Waning gibbous': 'Softly receding from full light across the late-night sky.',
  'Last quarter': 'Balanced in half-light, drifting toward the morning horizon.',
  'Waning crescent': 'A delicate fading crescent before the dawn.',
}

function daysBetween(from: CalendarDate, to: CalendarDate): number {
  const a = Date.UTC(from.year, from.month - 1, from.day)
  const b = Date.UTC(to.year, to.month - 1, to.day)
  return Math.round((b - a) / MS_PER_DAY)
}

function formatCountdown(days: number): string {
  if (days <= 0) return 'Today'
  if (days === 1) return 'Tomorrow'
  return `In ${days} days`
}

interface BirthdaySheetProps {
  birthday: CalendarDate
  today: CalendarDate
  thai: boolean
  onChange: (birthday: CalendarDate) => void
  onSelect: (date: CalendarDate) => void
  onShare: (moment: Date) => void
  onCompare: (birthday: CalendarDate) => void
  onClose: () => void
}

export function BirthdaySheet({
  birthday,
  today,
  thai,
  onChange,
  onSelect,
  onShare,
  onCompare,
  onClose,
}: BirthdaySheetProps) {
  const animate = !useReducedMotion()
  const pocket = usePocket()
  const noon = useMemo(() => localInstant(birthday, 12), [birthday])
  const phase = useMemo(() => getDayPhase(birthday), [birthday])
  const state = useMemo(() => getMoonState(noon), [noon])

  const thisYear = withMonth(birthday, today.year, birthday.month)
  const next = compareDates(thisYear, today) >= 0 ? thisYear : withMonth(birthday, today.year + 1, birthday.month)
  const nextInBounds = compareDates(next, MAX_DATE) <= 0
  const nextPhase = useMemo(() => getDayPhase(next), [next])
  const countdown = formatCountdown(daysBetween(today, next))
  const onCalendar = compareDates(birthday, MIN_DATE) >= 0

  const go = (date: CalendarDate) => {
    onSelect(date)
    onClose()
  }

  const actions = (
    <div className="flex flex-col gap-2 pocket:flex-row">
      <button
        type="button"
        disabled={!onCalendar}
        onClick={() => go(birthday)}
        className="flex h-10 pocket:h-11 w-full items-center justify-center rounded-full bg-highlight px-4 text-sm font-medium text-background transition-colors hover:bg-primary disabled:cursor-default disabled:opacity-40"
      >
        Explore Moon
      </button>
      <div className="grid grid-cols-2 gap-2 pocket:shrink-0">
        <button
          type="button"
          onClick={() => onShare(noon)}
          className="flex h-10 pocket:size-11 items-center justify-center gap-1.5 rounded-full border border-border bg-elevated/50 px-3 pocket:px-0 text-sm font-medium text-highlight transition-colors hover:bg-elevated"
        >
          <ShareIcon size={18} />
          <span className="pocket:sr-only">Share My Moon</span>
        </button>
        <button
          type="button"
          onClick={() => onCompare(birthday)}
          className="flex h-10 pocket:size-11 items-center justify-center gap-1.5 rounded-full border border-border bg-elevated/50 px-3 pocket:px-0 text-sm font-medium text-highlight transition-colors hover:bg-elevated"
        >
          <CompareIcon size={18} />
          <span className="pocket:sr-only">Compare today</span>
        </button>
      </div>
    </div>
  )

  return (
    <Sheet title="Birthday Moon" snaps={[0.8, 0.94]} footer={pocket ? actions : undefined} onClose={onClose}>
      <div className="flex flex-col gap-5 pocket:gap-4">
        <div>
          <p className="mb-2 type-overline">
            The Moon when you were born
          </p>
          <UnifiedDatePicker
            label="Birth date"
            value={birthday}
            minYear={FIRST_BIRTH_YEAR}
            maxYear={today.year}
            thai={thai}
            align="start"
            onChange={(date) => onChange(compareDates(date, today) > 0 ? today : date)}
          />
        </div>

        {/* Primary visual focus: Moon preview + centered phase, date, and poetic line */}
        <div className="flex flex-col items-center text-center">
          <CrossfadeMoon moment={noon} animate={animate} className="w-44 sm:w-48 pocket:w-32" />
          <h3 className="mt-4 min-h-7 pocket:mt-2 type-title text-xl text-highlight">{phase.name}</h3>
          <p className="mt-0.5 text-sm text-secondary">
            {formatWeekday(birthday)}, {formatDate(birthday)}
          </p>
          <p className="mt-2.5 max-w-xs min-h-9 text-xs leading-relaxed text-primary/85 italic">
            “{POETIC_PHASE[phase.name]}”
          </p>
        </div>

        {/* Compact three-column astronomical stats */}
        <dl className="grid grid-cols-3 gap-2 border-y border-border/60 py-3.5 pocket:py-2.5 text-center">
          <div className="min-w-0">
            <dt className="type-label">Illumination</dt>
            <dd className="mt-1 type-stat text-sm text-highlight">{formatIllumination(state.illumination)}</dd>
          </div>
          <div className="min-w-0">
            <dt className="type-label">Moon age</dt>
            <dd className="mt-1 type-stat text-sm text-highlight">{state.ageDays.toFixed(1)} d</dd>
          </div>
          <div className="min-w-0">
            <dt className="type-label">Distance</dt>
            <dd className="mt-1 type-stat text-sm text-highlight">{formatDistance(state.distanceKm)}</dd>
          </div>
        </dl>

        {/* Separated Thai lunar calendar information */}
        <section aria-label="Thai lunar calendar" className="border-b border-border/60 pb-4">
          <h4 className="mb-2 type-overline">Thai lunar calendar</h4>
          <Facts>
            <ThaiFacts date={birthday} />
          </Facts>
        </section>

        {/* Next birthday interactive row with countdown and phase preview */}
        {nextInBounds ? (
          <button
            type="button"
            onClick={() => go(next)}
            className="group flex w-full items-center gap-3 rounded-xl border border-border/70 bg-elevated/35 px-3 py-2.5 text-left transition-colors hover:border-border hover:bg-elevated"
          >
            <MoonIcon
              illumination={nextPhase.illumination}
              waxing={nextPhase.waxing}
              textured
              className="size-10 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-medium text-secondary">Next birthday</span>
                <span className="rounded-full bg-elevated px-2 py-0.5 text-2xs font-medium text-highlight">
                  {countdown}
                </span>
              </div>
              <p className="mt-0.5 text-sm font-medium text-highlight">
                {formatDate(next)} · <span className="font-normal text-primary">{nextPhase.name}</span>
              </p>
            </div>
            <Icon path={ICONS.next} />
          </button>
        ) : (
          <div className="flex items-center gap-3 rounded-xl border border-border/50 px-3 py-2.5">
            <MoonIcon
              illumination={nextPhase.illumination}
              waxing={nextPhase.waxing}
              textured
              className="size-10 shrink-0"
            />
            <div className="min-w-0 flex-1">
              <span className="text-xs font-medium text-secondary">Next birthday · {countdown}</span>
              <p className="mt-0.5 text-sm text-primary">
                {formatDate(next)} · {nextPhase.name}
              </p>
            </div>
          </div>
        )}

        {!pocket && actions}

        <p className="text-xs leading-relaxed text-secondary">
          {!onCalendar && `The main calendar starts in ${MIN_DATE.year}, so earlier birth dates are shown only here. `}
          Calculated for noon in your browser’s timezone. Your birth date stays on this device and is never saved or
          sent anywhere.
        </p>
      </div>
    </Sheet>
  )
}

/** Independently crossfades the Birthday Moon preview when the birth date changes. */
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
