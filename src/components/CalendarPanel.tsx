import {
  addMonths,
  isSameDate,
  MAX_YEAR,
  MIN_YEAR,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { MONTH_NAMES } from '../format'
import { Calendar, type CalendarView } from './Calendar'
import { IconButton, ICONS } from './controls'
import { Picker } from './Picker'

const MONTH_OPTIONS = MONTH_NAMES.map((text, i) => ({ value: i + 1, text, shortText: text.slice(0, 3) }))
const YEAR_OPTIONS = Array.from({ length: MAX_YEAR - MIN_YEAR + 1 }, (_, i) => ({
  value: MIN_YEAR + i,
  text: String(MIN_YEAR + i),
}))
const VIEWS: readonly { view: CalendarView; text: string }[] = [
  { view: 'month', text: 'Month' },
  { view: 'year', text: 'Year' },
]

interface CalendarPanelProps {
  view: CalendarView
  selected: CalendarDate
  today: CalendarDate
  onSelect: (date: CalendarDate) => void
  onViewChange: (view: CalendarView) => void
}

export function CalendarPanel({ view, selected, today, onSelect, onViewChange }: CalendarPanelProps) {
  const step = view === 'month' ? 1 : 12
  const previous = addMonths(selected, -step)
  const next = addMonths(selected, step)
  return (
    <section aria-label="Calendar" className="relative rounded-2xl bg-background/85 lg:-mx-4 lg:px-4 lg:py-2 [grid-area:calendar] lg:self-center">
      <div className="relative mb-2 flex flex-wrap items-center">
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
          label="Year"
          columns={5}
          value={selected.year}
          options={YEAR_OPTIONS}
          onChange={(year) => onSelect(withMonth(selected, year, selected.month))}
        />
        <IconButton
          label={`Next ${view}`}
          icon={ICONS.next}
          disabled={isSameDate(next, selected)}
          onClick={() => onSelect(next)}
        />
        <div role="group" aria-label="Calendar view" className="ml-auto flex">
          {VIEWS.map((option) => (
            <button
              key={option.view}
              type="button"
              aria-pressed={view === option.view}
              onClick={() => onViewChange(option.view)}
              className={`h-9 border-b-2 px-2 text-sm font-medium transition-colors ${
                view === option.view
                  ? 'border-accent text-highlight'
                  : 'border-transparent text-secondary hover:text-highlight'
              }`}
            >
              {option.text}
            </button>
          ))}
        </div>
      </div>
      <Calendar view={view} selected={selected} today={today} onSelect={onSelect} />
    </section>
  )
}
