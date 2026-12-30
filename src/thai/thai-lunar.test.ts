import { describe, expect, it } from 'vitest'
import { addDays, compareDates, type CalendarDate } from '../astronomy/calendar-date'
import { formatThaiLunar, toThaiLunar } from './thai-lunar'

const parse = (text: string): CalendarDate => {
  const [year, month, day] = text.split('-').map(Number) as [number, number, number]
  return { year, month, day }
}

/**
 * The day itself, not a substitute holiday. From holiday announcements of the Stock Exchange of
 * Thailand, the Bank of Thailand and listed companies, news reports, and the yearly tables of
 * timeanddate.com. Five rows of those tables are left out. Two are substitute days (2005-05-23 and
 * 2017-07-10), and two put Asalha 58 days after Visakha, which no month pattern allows (2008, 2010).
 * For Asalha 2020 sources give both 4 and 5 July, which the test below settles.
 */
const ANNOUNCED: Record<string, string[]> = {
  'Makha Bucha': [
    '2005-02-23', '2006-02-13', '2007-03-03', '2008-02-21', '2009-02-09', '2010-02-28',
    '2011-02-18', '2012-03-07', '2013-02-25', '2014-02-14', '2015-03-04', '2016-02-22',
    '2017-02-11', '2018-03-01', '2019-02-19', '2020-02-08', '2021-02-26', '2022-02-16',
    '2023-03-06', '2024-02-24', '2025-02-12', '2026-03-03', '2027-02-21',
  ],
  'Visakha Bucha': [
    '2004-06-02', '2006-05-12', '2007-05-31', '2008-05-19', '2009-05-08', '2010-05-28',
    '2011-05-17', '2012-06-04', '2013-05-24', '2014-05-13', '2015-06-01', '2016-05-20',
    '2017-05-10', '2018-05-29', '2019-05-18', '2020-05-06', '2021-05-26', '2022-05-15',
    '2023-06-03', '2024-05-22', '2025-05-11', '2026-05-31', '2027-05-20',
  ],
  'Asalha Bucha': [
    '2005-07-21', '2009-07-07', '2010-07-26', '2011-07-15', '2012-08-02', '2013-07-22',
    '2014-07-11', '2015-07-30', '2016-07-19', '2018-07-27', '2019-07-16', '2021-07-24',
    '2022-07-13', '2023-08-01', '2024-07-20', '2025-07-10', '2026-07-29', '2027-07-18',
  ],
  'Khao Phansa': ['2026-07-30'],
  'Ok Phansa': ['2024-10-17', '2025-10-07'],
  'Loy Krathong': ['2024-11-15', '2025-11-05'],
}

describe('thai lunar calendar', () => {
  it.each(Object.entries(ANNOUNCED))('puts %s on the announced dates', (festival, dates) => {
    for (const date of dates) expect(toThaiLunar(parse(date))?.festival, date).toBe(festival)
  })

  it('puts Asalha Bucha 2020 on 5 July', () => {
    // Makha Bucha fell on 2020-02-08 and 2021-02-26, 384 days apart. The calendar moves it from the
    // third to the fourth month in 2021, which takes 29 days, so lunar 2020 had 355 and an extra day.
    expect(toThaiLunar(parse('2020-07-05'))?.festival).toBe('Asalha Bucha')
  })

  it('lists the holy days of November and December 2026', () => {
    const holyDays = (month: number) =>
      Array.from({ length: 30 }, (_, i) => i + 1).filter((day) => toThaiLunar({ year: 2026, month, day })!.holyDay)
    expect(holyDays(11)).toEqual([3, 9, 17, 24])
    expect(holyDays(12)).toEqual([2, 9, 17, 24])
  })

  it('names the repeated month 8 of an extra-month year', () => {
    expect(formatThaiLunar(toThaiLunar(parse('2026-07-29'))!)).toBe('ขึ้น 15 ค่ำ เดือน 8 หลัง')
    expect(formatThaiLunar(toThaiLunar(parse('2027-07-18'))!)).toBe('ขึ้น 15 ค่ำ เดือน 8')
  })

  it('gives month 7 its extra day only in an extra-day year', () => {
    const lastOfMonth7 = (year: number) => {
      let last = 0
      for (let date = { year, month: 5, day: 1 }; date.month < 9; date = addDays(date, 1)) {
        const lunar = toThaiLunar(date)!
        if (lunar.month === 7 && !lunar.waxing) last = Math.max(last, lunar.day)
      }
      return last
    }
    expect(lastOfMonth7(2025)).toBe(15)
    expect(lastOfMonth7(2024)).toBe(14)
  })

  it('advances one lunar day per civil day across the whole supported range', () => {
    let previous = toThaiLunar(parse('1998-01-01'))!
    for (let date = parse('1998-01-02'); compareDates(date, parse('2029-12-31')) <= 0; date = addDays(date, 1)) {
      const lunar = toThaiLunar(date)!
      const next = lunar.day === previous.day + 1 && lunar.waxing === previous.waxing && lunar.month === previous.month
      const half = lunar.day === 1 && (lunar.waxing !== previous.waxing)
      expect(next || half, JSON.stringify(date)).toBe(true)
      previous = lunar
    }
  })

  it('refuses dates that no validated calendar covers', () => {
    expect(toThaiLunar(parse('1997-12-31'))).toBeNull()
    expect(toThaiLunar(parse('2029-12-31'))).not.toBeNull()
    expect(toThaiLunar(parse('2030-01-01'))).toBeNull()
  })
})
