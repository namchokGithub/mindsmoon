import { daysInMonth, withMonth, type CalendarDate } from '../astronomy/calendar-date'
import { MONTH_NAMES, toBuddhistYear } from '../format'
import { Picker } from './Picker'

const MONTH_OPTIONS = MONTH_NAMES.map((text, i) => ({ value: i + 1, text, shortText: text.slice(0, 3) }))

interface DateFieldProps {
  label: string
  value: CalendarDate
  minYear: number
  maxYear: number
  /** Lists years in the Buddhist Era. */
  thai: boolean
  onChange: (date: CalendarDate) => void
}

/** A date built from three pickers, which cannot name a day that does not exist. */
export function DateField({ label, value, minYear, maxYear, thai, onChange }: DateFieldProps) {
  const { year, month, day } = value
  return (
    <div role="group" aria-label={label} className="relative flex">
      <Picker
        label="Day"
        columns={5}
        value={day}
        options={Array.from({ length: daysInMonth(year, month) }, (_, i) => ({ value: i + 1, text: String(i + 1) }))}
        onChange={(next) => onChange({ ...value, day: next })}
      />
      <Picker
        label="Month"
        columns={3}
        value={month}
        options={MONTH_OPTIONS}
        onChange={(next) => onChange(withMonth(value, year, next))}
      />
      <Picker
        label={thai ? 'Year, Buddhist Era' : 'Year'}
        columns={5}
        value={year}
        options={Array.from({ length: maxYear - minYear + 1 }, (_, i) => ({
          value: minYear + i,
          text: String(thai ? toBuddhistYear({ year: minYear + i, month }) : minYear + i),
        }))}
        onChange={(next) => onChange(withMonth(value, next, month))}
      />
    </div>
  )
}
