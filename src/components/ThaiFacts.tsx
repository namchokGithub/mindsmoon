import type { CalendarDate } from '../astronomy/calendar-date'
import { toBuddhistYear } from '../format'
import {
  formatThaiLunar,
  THAI_LUNAR_ANNOUNCED_YEAR,
  THAI_LUNAR_FIRST_YEAR,
  THAI_LUNAR_LAST_YEAR,
  toThaiLunar,
} from '../thai/thai-lunar'
import { Fact } from './Fact'

/** Rows for a Facts list. */
export function ThaiFacts({ date }: { date: CalendarDate }) {
  const lunar = toThaiLunar(date)
  return (
    <>
      <Fact term="Year">
        {toBuddhistYear(date)} B.E. <span className="text-secondary">{date.year} C.E.</span>
      </Fact>
      <Fact term="Thai lunar" text>
        {lunar ? (
          <>
            <span lang="th">{formatThaiLunar(lunar)}</span>
            <span className="block text-secondary">
              {lunar.waxing ? 'Waxing' : 'Waning'} {lunar.day}, {lunar.secondEighth ? 'second month 8' : `month ${lunar.month}`}
            </span>
            {/* There on every day, so that nothing below it moves. */}
            <span className="block min-h-5">
              {lunar.festival ? `${lunar.festival}${lunar.holyDay ? ', holy day' : ''}` : lunar.holyDay && 'Holy day (wan phra)'}
            </span>
            {date.year > THAI_LUNAR_ANNOUNCED_YEAR && (
              <span className="block text-secondary">From the almanac, not yet announced</span>
            )}
          </>
        ) : (
          <span className="text-secondary">
            Not available. Reliable dates cover {THAI_LUNAR_FIRST_YEAR} to {THAI_LUNAR_LAST_YEAR}.
          </span>
        )}
      </Fact>
    </>
  )
}
