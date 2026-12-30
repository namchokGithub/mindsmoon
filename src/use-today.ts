import { useEffect, useState } from 'react'
import { clampDate, isSameDate, toCalendarDate, type CalendarDate } from './astronomy/calendar-date'

const readToday = () => clampDate(toCalendarDate(new Date()))

/** The current local date. Follows midnight and wakes from sleep. */
export function useToday(): CalendarDate {
  const [today, setToday] = useState(readToday)
  useEffect(() => {
    const refresh = () =>
      setToday((shown) => {
        const now = readToday()
        return isSameDate(shown, now) ? shown : now
      })
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return today
}
