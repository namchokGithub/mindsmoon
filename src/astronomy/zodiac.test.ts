import { Constellation } from 'astronomy-engine'
import { expect, it } from 'vitest'
import figureLines from './constellation-lines.json'
import reference from './reference-exploration.json'
import { getConstellationFigures, getEclipticConstellations, getSunPassage, getZodiacPositions, normalizeDegrees, toSignPosition, TROPICAL_SIGNS } from './zodiac'

/** The part of each IAU name that starts its abbreviation, for those along the zodiac. */
const NAMES: Record<string, string> = {
  Ari: 'Aries', Aur: 'Auriga', Tau: 'Taurus', Gem: 'Gemini', Cnc: 'Cancer', Leo: 'Leo', Vir: 'Virgo', Lib: 'Libra',
  Sco: 'Scorpius', Oph: 'Ophiuchus', Sgr: 'Sagittarius', Cap: 'Capricornus', Aqr: 'Aquarius', Psc: 'Pisces',
  Cet: 'Cetus', Ori: 'Orion', Sex: 'Sextans', Crv: 'Corvus',
}
const apart = (a: number, b: number) => Math.abs(normalizeDegrees(a - b + 180) - 180)

it('places the Moon and the Sun where JPL Horizons does, 1998 to 2100', () => {
  expect(reference.horizonsEcliptic).toHaveLength(38)
  for (const { time, moon, sun } of reference.horizonsEcliptic) {
    const found = getZodiacPositions(new Date(time))
    // Forecasts of the Earth's slowing rotation differ. The gap grows evenly to 0.02° by 2100.
    expect(apart(found.moon.longitude, moon[0] as number), time).toBeLessThan(0.025)
    expect(Math.abs(found.moon.latitude - (moon[1] as number)), time).toBeLessThan(0.01)
    expect(apart(found.sun.longitude, sun[0] as number), time).toBeLessThan(0.01)
    expect(found.moon.constellation, time).toBe(NAMES[moon[2] as string])
    expect(found.sun.constellation, time).toBe(NAMES[sun[1] as string])
  }
})

it('starts each sign exactly on its boundary', () => {
  TROPICAL_SIGNS.forEach((sign, i) => {
    expect(toSignPosition(i * 30)).toEqual({ sign, degrees: 0 })
    expect(toSignPosition(i * 30 + 29.999999).sign).toBe(sign)
    expect(toSignPosition(i * 30 - 0.000001).sign).toBe(TROPICAL_SIGNS[(i + 11) % 12])
  })
  expect(toSignPosition(360)).toEqual({ sign: 'Aries', degrees: 0 })
  expect(toSignPosition(-1e-15)).toEqual({ sign: 'Aries', degrees: 0 })
})

it('moves the Sun into Aries at the March equinox', () => {
  // US Naval Observatory: 2026-03-20 14:46 UT
  expect(toSignPosition(getZodiacPositions(new Date('2026-03-20T14:43Z')).sun.longitude).sign).toBe('Pisces')
  expect(toSignPosition(getZodiacPositions(new Date('2026-03-20T14:49Z')).sun.longitude).sign).toBe('Aries')
})

it('covers the whole ecliptic with thirteen constellations, which are not the signs', () => {
  const spans = getEclipticConstellations(2026)
  expect(spans.map((span) => span.name)).toEqual([
    'Aries', 'Taurus', 'Gemini', 'Cancer', 'Leo', 'Virgo', 'Libra', 'Scorpius', 'Ophiuchus', 'Sagittarius',
    'Capricornus', 'Aquarius', 'Pisces',
  ])
  expect(spans.reduce((sum, { from, to }) => sum + to - from, 0)).toBeCloseTo(360, 6)
  spans.forEach((span, i) => expect(normalizeDegrees(span.to)).toBeCloseTo(spans[(i + 1) % 13]!.from, 6))
  // The equinox lies in Pisces, so the sign Aries does not begin in the constellation.
  expect(spans[0]!.from).toBeGreaterThan(28)
  // Precession carries every boundary forward by about 1.4° in a century.
  expect(getEclipticConstellations(2100)[0]!.from - getEclipticConstellations(2000)[0]!.from).toBeCloseTo(1.4, 1)
})

it('dates the passage of the Sun through a sign', () => {
  // US Naval Observatory, 2026: equinoxes 20 March 14:46 and 23 September 00:05, solstices 21 June 08:24 and 21 December 20:50
  const middle = new Date('2026-07-01T00:00Z')
  const clock = (time: Date) => time.toISOString().slice(0, 10)
  expect(clock(getSunPassage('Aries', middle).enters)).toBe('2026-03-20')
  expect(clock(getSunPassage('Gemini', middle).leaves)).toBe('2026-06-21')
  expect(clock(getSunPassage('Virgo', middle).leaves)).toBe('2026-09-23')
  expect(clock(getSunPassage('Sagittarius', middle).leaves)).toBe('2026-12-21')
  expect(clock(getSunPassage('Capricorn', middle).leaves)).toBe('2027-01-20')
  // In January the Sun is still in the passage that began the year before.
  expect(clock(getSunPassage('Capricorn', new Date('2026-01-18T12:00Z')).enters)).toBe('2025-12-21')
  expect(clock(getSunPassage('Capricorn', new Date('2026-01-25T12:00Z')).enters)).toBe('2026-12-21')
})

it('draws each figure with stars inside the official boundaries of its constellation', () => {
  for (const [name, lines] of Object.entries(figureLines)) {
    for (const [ra, dec] of lines.flat()) expect(Constellation(ra! / 15, dec!).name, `${ra} ${dec}`).toBe(name)
  }
})

it('places the bright stars of the zodiac', () => {
  // Hipparcos, ecliptic of J2000: Regulus 149.83° +0.46°, Spica 203.84° −2.05°, Antares 249.76° −4.57°, Aldebaran 69.79° −5.47°
  const stars = getConstellationFigures(2000).flatMap(({ lines }) => lines.flat())
  for (const [longitude, latitude] of [[149.83, 0.46], [203.84, -2.05], [249.76, -4.57], [69.79, -5.47]] as const) {
    const near = stars.some((star) => apart(star.longitude, longitude) < 0.03 && Math.abs(star.latitude - latitude) < 0.03)
    expect(near, String(longitude)).toBe(true)
  }
})
