import { useMemo } from 'react'
import {
  compareDates,
  localInstant,
  MAX_DATE,
  MIN_DATE,
  withMonth,
  type CalendarDate,
} from '../astronomy/calendar-date'
import { getDayPhase, getMoonState } from '../astronomy/moon'
import { formatDate, formatDistance, formatIllumination, formatWeekday } from '../format'
import { DateField } from './DateField'
import { TextButton } from './controls'
import { Fact, Facts } from './Fact'
import { MoonDisc } from './MoonDisc'
import { Sheet } from './Sheet'
import { ThaiFacts } from './ThaiFacts'

const FIRST_BIRTH_YEAR = 1900

interface BirthdaySheetProps {
  birthday: CalendarDate
  today: CalendarDate
  thai: boolean
  onChange: (birthday: CalendarDate) => void
  onSelect: (date: CalendarDate) => void
  onClose: () => void
}

export function BirthdaySheet({ birthday, today, thai, onChange, onSelect, onClose }: BirthdaySheetProps) {
  const noon = useMemo(() => localInstant(birthday, 12), [birthday])
  const state = useMemo(() => getMoonState(noon), [noon])
  const thisYear = withMonth(birthday, today.year, birthday.month)
  const next = compareDates(thisYear, today) >= 0 ? thisYear : withMonth(birthday, today.year + 1, birthday.month)
  const onCalendar = compareDates(birthday, MIN_DATE) >= 0
  const go = (date: CalendarDate) => {
    onSelect(date)
    onClose()
  }
  return (
    <Sheet title="Birthday Moon" onClose={onClose}>
      <div className="-ml-2">
        <DateField
          label="Birth date"
          value={birthday}
          minYear={FIRST_BIRTH_YEAR}
          maxYear={today.year}
          thai={thai}
          onChange={(date) => onChange(compareDates(date, today) > 0 ? today : date)}
        />
      </div>
      <MoonDisc moment={noon} className="mx-auto my-5 w-48" />
      <p className="mb-3 text-lg">
        {getDayPhase(birthday).name}
        <span className="block text-sm text-secondary">
          {formatWeekday(birthday)}, {formatDate(birthday)}
        </span>
      </p>
      <Facts>
        <Fact term="Illumination">{formatIllumination(state.illumination)}</Fact>
        <Fact term="Moon age">{state.ageDays.toFixed(1)} days</Fact>
        <Fact term="Distance">{formatDistance(state.distanceKm)}</Fact>
        <ThaiFacts date={birthday} />
      </Facts>
      <div className="mt-4 -ml-3 flex flex-wrap">
        {onCalendar && <TextButton onClick={() => go(birthday)}>Go to this day</TextButton>}
        {compareDates(next, MAX_DATE) <= 0 && (
          <TextButton onClick={() => go(next)}>Go to next birthday, {formatDate(next)}</TextButton>
        )}
      </div>
      <p className="mt-3 text-xs text-secondary">
        {!onCalendar && `The main calendar starts in ${MIN_DATE.year}, so an earlier birth date is shown only here. `}
        Calculated for noon in your browser’s timezone. Your birth date is not saved or sent anywhere.
      </p>
    </Sheet>
  )
}
