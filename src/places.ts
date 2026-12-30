import type { Coordinates } from './astronomy/observer'

export interface Place {
  readonly name: string
  readonly coordinates: Coordinates
  /** IANA name. Absent for typed or measured coordinates, which use the browser timezone. */
  readonly timeZone?: string
}

const city = (name: string, latitude: number, longitude: number, timeZone: string): Place => ({
  name,
  coordinates: { latitude, longitude },
  timeZone,
})

/** The first city of each timezone is the default for browsers set to that timezone. */
export const CITIES: readonly Place[] = [
  city('Bangkok', 13.75, 100.5, 'Asia/Bangkok'),
  city('Chiang Mai', 18.79, 98.98, 'Asia/Bangkok'),
  city('Khon Kaen', 16.43, 102.83, 'Asia/Bangkok'),
  city('Phuket', 7.88, 98.39, 'Asia/Bangkok'),
  city('Amsterdam', 52.37, 4.9, 'Europe/Amsterdam'),
  city('Athens', 37.98, 23.73, 'Europe/Athens'),
  city('Auckland', -36.85, 174.76, 'Pacific/Auckland'),
  city('Beijing', 39.9, 116.41, 'Asia/Shanghai'),
  city('Berlin', 52.52, 13.41, 'Europe/Berlin'),
  city('Buenos Aires', -34.6, -58.38, 'America/Argentina/Buenos_Aires'),
  city('Cairo', 30.04, 31.24, 'Africa/Cairo'),
  city('Cape Town', -33.92, 18.42, 'Africa/Johannesburg'),
  city('Chicago', 41.88, -87.63, 'America/Chicago'),
  city('Delhi', 28.61, 77.21, 'Asia/Kolkata'),
  city('Denver', 39.74, -104.99, 'America/Denver'),
  city('Dhaka', 23.81, 90.41, 'Asia/Dhaka'),
  city('Dubai', 25.2, 55.27, 'Asia/Dubai'),
  city('Hanoi', 21.03, 105.85, 'Asia/Ho_Chi_Minh'),
  city('Hong Kong', 22.32, 114.17, 'Asia/Hong_Kong'),
  city('Honolulu', 21.31, -157.86, 'Pacific/Honolulu'),
  city('Istanbul', 41.01, 28.98, 'Europe/Istanbul'),
  city('Jakarta', -6.21, 106.85, 'Asia/Jakarta'),
  city('Karachi', 24.86, 67.01, 'Asia/Karachi'),
  city('Kuala Lumpur', 3.14, 101.69, 'Asia/Kuala_Lumpur'),
  city('Lagos', 6.52, 3.38, 'Africa/Lagos'),
  city('London', 51.51, -0.13, 'Europe/London'),
  city('Los Angeles', 34.05, -118.24, 'America/Los_Angeles'),
  city('Madrid', 40.42, -3.7, 'Europe/Madrid'),
  city('Manila', 14.6, 120.98, 'Asia/Manila'),
  city('Melbourne', -37.81, 144.96, 'Australia/Melbourne'),
  city('Mexico City', 19.43, -99.13, 'America/Mexico_City'),
  city('Moscow', 55.76, 37.62, 'Europe/Moscow'),
  city('Nairobi', -1.29, 36.82, 'Africa/Nairobi'),
  city('New York', 40.71, -74.01, 'America/New_York'),
  city('Paris', 48.86, 2.35, 'Europe/Paris'),
  city('Perth', -31.95, 115.86, 'Australia/Perth'),
  city('Phnom Penh', 11.56, 104.92, 'Asia/Phnom_Penh'),
  city('Reykjavik', 64.15, -21.94, 'Atlantic/Reykjavik'),
  city('Rome', 41.9, 12.5, 'Europe/Rome'),
  city('São Paulo', -23.55, -46.63, 'America/Sao_Paulo'),
  city('Seoul', 37.57, 126.98, 'Asia/Seoul'),
  city('Singapore', 1.35, 103.82, 'Asia/Singapore'),
  city('Sydney', -33.87, 151.21, 'Australia/Sydney'),
  city('Taipei', 25.03, 121.57, 'Asia/Taipei'),
  city('Tokyo', 35.68, 139.69, 'Asia/Tokyo'),
  city('Toronto', 43.65, -79.38, 'America/Toronto'),
  city('Tromsø', 69.65, 18.96, 'Europe/Oslo'),
  city('Vancouver', 49.28, -123.12, 'America/Vancouver'),
  city('Vientiane', 17.98, 102.63, 'Asia/Vientiane'),
  city('Yangon', 16.84, 96.17, 'Asia/Yangon'),
]

/** Browsers disagree on aliases such as Asia/Calcutta, so ask this one how it spells each name. */
const canonical = (timeZone: string) => new Intl.DateTimeFormat('en', { timeZone }).resolvedOptions().timeZone

/** A city that shares the browser timezone, or null when the list has none. */
export function guessPlace(browserTimeZone: string): Place | null {
  return CITIES.find((place) => canonical(place.timeZone!) === browserTimeZone) ?? null
}

/** For example 13°45′ N, 100°30′ E. */
export function formatCoordinates({ latitude, longitude }: Coordinates): string {
  const angle = (value: number, positive: string, negative: string) => {
    const minutes = Math.round(Math.abs(value) * 60)
    return `${Math.floor(minutes / 60)}°${String(minutes % 60).padStart(2, '0')}′ ${value < 0 ? negative : positive}`
  }
  return `${angle(latitude, 'N', 'S')}, ${angle(longitude, 'E', 'W')}`
}
