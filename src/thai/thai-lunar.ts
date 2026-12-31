import type { CalendarDate } from '../astronomy/calendar-date'

/**
 * The Thai lunar calendar follows published year types, not the sky. A normal lunar year has 354
 * days. An extra-day year (athikawan) lengthens month 7 to 30 days. An extra-month year (athikamat)
 * repeats month 8. The authorities choose the type, so no formula gives it for certain.
 *
 * These years come from the table in python-holidays (MIT), copied there from the printed
 * 1757–2157 almanac and corrected against official holidays. It starts with 1914. For 1998 to 2029
 * the traditional Suriyayatra rules agree, except that 2014 was published as a normal year. Before
 * 1998 the rules often put the extra day in another year, and birth and ordination dates recorded
 * with their lunar day side with the table. From 2030 the two disagree with nothing to settle it, so this module stops there.
 */
const EXTRA_DAY_YEARS = new Set([
  1914, 1917, 1925, 1929, 1933, 1936, 1945, 1949, 1952, 1957, 1963, 1970, 1973, 1979,
  1987, 1990, 1997, 2000, 2005, 2009, 2016, 2020, 2025,
])
const EXTRA_MONTH_YEARS = new Set([
  1915, 1918, 1920, 1923, 1926, 1928, 1931, 1934, 1937, 1939, 1942, 1944, 1947, 1950,
  1953, 1956, 1958, 1961, 1964, 1966, 1969, 1972, 1975, 1977, 1980, 1983, 1985, 1988,
  1991, 1993, 1996, 1999, 2002, 2004, 2007, 2010, 2012, 2015, 2018, 2021, 2023, 2026,
  2029,
])

export const THAI_LUNAR_FIRST_YEAR = 1914
export const THAI_LUNAR_LAST_YEAR = 2029
/** Official holidays are announced this far. Later dates follow the almanac and can still change. */
export const THAI_LUNAR_ANNOUNCED_YEAR = 2027

export interface ThaiLunarDate {
  /** 1 to 12, starting around December. */
  readonly month: number
  /** The repeated month 8 of an extra-month year. */
  readonly secondEighth: boolean
  readonly waxing: boolean
  /** Day of the waxing or waning half, 1 to 15. */
  readonly day: number
  /** Wan phra: days 8 and 15 waxing, day 8 waning, and the last day of the month. */
  readonly holyDay: boolean
  readonly festival: string | null
}

const MS_PER_DAY = 86_400_000
/** 1 waxing, month 1 of the lunar year that contains most of 1914. */
const FIRST_NEW_YEAR = Date.UTC(1913, 10, 28) / MS_PER_DAY

interface LunarMonth {
  readonly month: number
  readonly secondEighth: boolean
  readonly days: number
}

function monthsOf(year: number): LunarMonth[] {
  const months = Array.from({ length: 12 }, (_, i) => ({
    month: i + 1,
    secondEighth: false,
    days: i % 2 === 0 ? 29 : 30,
  }))
  if (EXTRA_DAY_YEARS.has(year)) months[6]!.days = 30
  if (EXTRA_MONTH_YEARS.has(year)) months.splice(8, 0, { month: 8, secondEighth: true, days: 30 })
  return months
}

/** First day of every lunar month from the start of the table, as days since 1970. */
const MONTH_TABLE = (() => {
  const table: (LunarMonth & { start: number; extraMonthYear: boolean })[] = []
  let start = FIRST_NEW_YEAR
  // The last supported December belongs to the next lunar year.
  for (let year = THAI_LUNAR_FIRST_YEAR; year <= THAI_LUNAR_LAST_YEAR + 1; year++) {
    for (const month of monthsOf(year)) {
      table.push({ ...month, start, extraMonthYear: EXTRA_MONTH_YEARS.has(year) })
      start += month.days
    }
  }
  return table
})()

/** The Thai Sangha introduced Asalha Bucha in 1958. The older festivals have no such limit. */
const FIRST_ASALHA_BUCHA = 1958

/** Festivals move one month later in an extra-month year, up to the repeated month 8. */
function festivalOn(lunar: Omit<ThaiLunarDate, 'festival'>, extraMonthYear: boolean, year: number): string | null {
  const { month, secondEighth, waxing, day } = lunar
  const shift = extraMonthYear ? 1 : 0
  const asalhaMonth = month === 8 && secondEighth === extraMonthYear
  if (!waxing) return day === 1 && asalhaMonth ? 'Khao Phansa' : null
  if (day !== 15) return null
  if (month === 3 + shift) return 'Makha Bucha'
  if (month === 6 + shift) return 'Visakha Bucha'
  if (asalhaMonth && year >= FIRST_ASALHA_BUCHA) return 'Asalha Bucha'
  if (month === 11) return 'Ok Phansa'
  if (month === 12) return 'Loy Krathong'
  return null
}

/** The Thai lunar date of a civil date, or null where no validated calendar covers it. */
export function toThaiLunar({ year, month, day }: CalendarDate): ThaiLunarDate | null {
  if (year < THAI_LUNAR_FIRST_YEAR || year > THAI_LUNAR_LAST_YEAR) return null
  const days = Date.UTC(year, month - 1, day) / MS_PER_DAY
  const found = MONTH_TABLE.findLast((entry) => entry.start <= days)!
  const dayOfMonth = days - found.start + 1
  const waxing = dayOfMonth <= 15
  const lunar = {
    month: found.month,
    secondEighth: found.secondEighth,
    waxing,
    day: waxing ? dayOfMonth : dayOfMonth - 15,
    holyDay: [8, 15, 23, found.days].includes(dayOfMonth),
  }
  return { ...lunar, festival: festivalOn(lunar, found.extraMonthYear, year) }
}

const THAI_MONTH_NAMES = ['อ้าย', 'ยี่', '3', '4', '5', '6', '7', '8', '9', '10', '11', '12']

/** For example ขึ้น 15 ค่ำ เดือน 8 หลัง. */
export function formatThaiLunar({ month, secondEighth, waxing, day }: ThaiLunarDate): string {
  const name = THAI_MONTH_NAMES[month - 1]!
  return `${formatThaiLunarDay({ waxing, day })} ค่ำ เดือน${month > 2 ? ' ' : ''}${name}${secondEighth ? ' หลัง' : ''}`
}

export function formatThaiLunarDay({ waxing, day }: Pick<ThaiLunarDate, 'waxing' | 'day'>): string {
  return `${waxing ? 'ขึ้น' : 'แรม'} ${day}`
}
