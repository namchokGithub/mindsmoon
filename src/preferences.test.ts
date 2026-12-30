import { expect, it } from 'vitest'
import { formatCoordinates, guessPlace } from './places'
import { DEFAULTS, parsePreferences, type Preferences } from './preferences'

it('reads back what it stored', () => {
  const stored: Preferences = {
    view: 'year', thai: true, astrology: false, simpleMoon: true, music: false, welcome: false, interval: 'hour', speed: 8,
    place: { name: 'Bangkok', coordinates: { latitude: 13.75, longitude: 100.5 }, timeZone: 'Asia/Bangkok' },
  }
  expect(parsePreferences(JSON.stringify(stored))).toEqual(stored)
})

it('falls back field by field when storage holds something else', () => {
  for (const text of [null, '', 'null', '[]', '{"speed":999}']) expect(parsePreferences(text)).toEqual(DEFAULTS)
  const place = (value: unknown) => parsePreferences(JSON.stringify({ thai: true, place: value }))
  expect(place({ name: 'X', coordinates: { latitude: 91, longitude: 0 } })).toEqual({ ...DEFAULTS, thai: true })
  expect(place({ name: 'X', coordinates: { latitude: 1, longitude: 2 }, timeZone: 'Moon/Base' }).place).toEqual({
    name: 'X', coordinates: { latitude: 1, longitude: 2 },
  })
})

it('guesses a city from the browser timezone, including old names', () => {
  expect(guessPlace('Asia/Bangkok')?.name).toBe('Bangkok')
  const spelled = new Intl.DateTimeFormat('en', { timeZone: 'Asia/Calcutta' }).resolvedOptions().timeZone
  expect(guessPlace(spelled)?.name).toBe('Delhi')
  expect(guessPlace('Etc/UTC')).toBeNull()
})

it('writes coordinates in degrees and minutes', () => {
  expect(formatCoordinates({ latitude: 13.75, longitude: 100.5 })).toBe('13°45′ N, 100°30′ E')
  expect(formatCoordinates({ latitude: -0.5, longitude: -73.9999 })).toBe('0°30′ S, 74°00′ W')
})
