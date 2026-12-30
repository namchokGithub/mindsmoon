import { useEffect, useState } from 'react'
import { clampDate, isSameDate, toCalendarDate, type CalendarDate } from './astronomy/calendar-date'
import { localTimeZone } from './astronomy/time-zone'

interface LocalDay {
  readonly today: CalendarDate
  readonly timeZone: string
}

const readLocalDay = (): LocalDay => ({
  today: clampDate(toCalendarDate(new Date())),
  timeZone: localTimeZone(),
})

/** The current local date and timezone. Follows midnight, wakes from sleep, and travel. */
export function useLocalDay(): LocalDay {
  const [day, setDay] = useState(readLocalDay)
  useEffect(() => {
    const refresh = () =>
      setDay((shown) => {
        const now = readLocalDay()
        return isSameDate(shown.today, now.today) && shown.timeZone === now.timeZone ? shown : now
      })
    const timer = setInterval(refresh, 60_000)
    document.addEventListener('visibilitychange', refresh)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', refresh)
    }
  }, [])
  return day
}
