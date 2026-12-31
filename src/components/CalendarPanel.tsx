import {
  addMonths,
  isSameDate,
  MAX_YEAR,
  MIN_YEAR,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { MONTH_NAMES, toBuddhistYear } from '../format'
import { THAI_LUNAR_FIRST_YEAR, THAI_LUNAR_LAST_YEAR } from '../thai/thai-lunar'
import { Calendar, type CalendarView } from './Calendar'
import { IconButton, ICONS, Tabs } from './controls'
import { Picker } from './Picker'

const MONTH_OPTIONS = MONTH_NAMES.map((text, i) => ({ value: i + 1, text, shortText: text.slice(0, 3) }))
const YEARS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => MIN_YEAR + i)
const YEAR_OPTIONS = YEARS.map((value) => ({ value, text: String(value) }))
const BUDDHIST_YEAR_OPTIONS = YEARS.map((value) => ({ value, text: String(toBuddhistYear({ year: value, month: 1 })) }))
const VIEWS = [
  { value: 'month', text: 'Month' },
  { value: 'year', text: 'Year' },
] as const
const CALENDARS = [
  { value: 'gregorian', text: 'Gregorian' },
  { value: 'thai', text: 'Thai Lunar' },
] as const

interface CalendarPanelProps {
  view: CalendarView
  selected: CalendarDate
  today: CalendarDate
  thai: boolean
  glideSeconds: number
  onSelect: (date: CalendarDate) => void
  onViewChange: (view: CalendarView) => void
  onThaiChange: (thai: boolean) => void
}

export function CalendarPanel(props: CalendarPanelProps) {
  const { view, selected, today, thai, glideSeconds, onSelect, onViewChange, onThaiChange } = props
  const step = view === 'month' ? 1 : 12
  const previous = addMonths(selected, -step)
  const next = addMonths(selected, step)
  const covered = selected.year >= THAI_LUNAR_FIRST_YEAR && selected.year <= THAI_LUNAR_LAST_YEAR
  return (
    <section aria-label="Calendar" className="reveal relative rounded-2xl bg-background/85 pocket:rounded-none pocket:bg-transparent [--reveal-delay:1.15s] lg:-mx-4 lg:px-4 lg:py-2 [grid-area:calendar] lg:self-center">
      <div className="relative mb-2 flex flex-wrap items-center pocket:mb-1">
        <IconButton
          label={`Previous ${view}`}
          icon={ICONS.previous}
          disabled={isSameDate(previous, selected)}
          onClick={() => onSelect(previous)}
        />
        <Picker
          label="Month"
          columns={3}
          value={selected.month}
          options={MONTH_OPTIONS}
          onChange={(month) => onSelect(withMonth(selected, selected.year, month))}
        />
        <Picker
          label={thai ? 'Year, Buddhist Era' : 'Year'}
          columns={5}
          value={selected.year}
          options={thai ? BUDDHIST_YEAR_OPTIONS : YEAR_OPTIONS}
          onChange={(year) => onSelect(withMonth(selected, year, selected.month))}
        />
        <IconButton
          label={`Next ${view}`}
          icon={ICONS.next}
          disabled={isSameDate(next, selected)}
          onClick={() => onSelect(next)}
        />
        <div className="ml-auto">
          <Tabs label="Calendar view" value={view} options={VIEWS} onChange={onViewChange} />
        </div>
      </div>
      <Calendar view={view} selected={selected} today={today} thai={thai} glideSeconds={glideSeconds} onSelect={onSelect} />
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1">
        <Tabs
          pill
          label="Calendar information"
          value={thai ? 'thai' : 'gregorian'}
          options={CALENDARS}
          onChange={(calendar) => onThaiChange(calendar === 'thai')}
        />
        {thai && (
          <p className="text-xs text-secondary">
            {covered
              ? 'Underlined days are holy days.'
              : `Thai lunar dates cover ${THAI_LUNAR_FIRST_YEAR + 543}–${THAI_LUNAR_LAST_YEAR + 543} B.E. only.`}
          </p>
        )}
      </div>
    </section>
  )
}
