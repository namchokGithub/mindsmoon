import type { Mode } from './modes'

/** The animated drawings in LunarDiagrams. */
export type DiagramName = 'phases' | 'locking' | 'distance' | 'tides' | 'eclipses'

export interface Source {
  readonly text: string
  readonly url: string
}

export interface Lesson {
  readonly diagram: DiagramName
  readonly title: string
  readonly text: string
  /** What the drawing leaves out or exaggerates. */
  readonly note: string
  readonly explore: { readonly mode: Mode; readonly text: string }
  readonly sources: readonly Source[]
}

export const LESSONS: readonly Lesson[] = [
  {
    diagram: 'phases',
    title: 'Why the Moon has phases',
    text: 'The Sun always lights half of the Moon. As the Moon goes round the Earth, we see that half from a changing angle. The Earth’s shadow plays no part, except during an eclipse. From one new moon to the next takes about 29.5 days.',
    note: 'Not to scale. Seen from above the north pole, with sunlight from the right.',
    explore: { mode: 'orbit', text: 'See the angles in Orbit' },
    sources: [
      { text: 'NASA, Moon Phases', url: 'https://science.nasa.gov/moon/moon-phases/' },
      { text: 'US Naval Observatory, Phases of the Moon', url: 'https://aa.usno.navy.mil/faq/moon_phases' },
    ],
  },
  {
    diagram: 'locking',
    title: 'Why we see one side',
    text: 'The Moon turns once on its axis in the time it takes to go once round the Earth, so the same side faces us. The far side gets just as much sunlight. Small wobbles, called libration, let us see about 59% of the surface over time.',
    note: 'Not to scale. The line marks the middle of the near side.',
    explore: { mode: 'surface', text: 'Explore both sides in Surface' },
    sources: [
      { text: 'NASA, Tidal Locking', url: 'https://science.nasa.gov/moon/tidal-locking/' },
      { text: 'NASA, Moon Wobble', url: 'https://svs.gsfc.nasa.gov/10836' },
    ],
  },
  {
    diagram: 'distance',
    title: 'Why its size changes',
    text: 'The orbit is an ellipse, so the distance varies between about 356,000 and 407,000 km. Near perigee, the closest point, a full moon looks up to 14% wider than at apogee.',
    note: 'The ellipse is stretched to make it visible. The change in the size of the disc is true to scale.',
    explore: { mode: 'orbit', text: 'See the path in Orbit' },
    sources: [
      { text: 'NASA, Eclipses and the Moon’s Orbit', url: 'https://eclipse.gsfc.nasa.gov/SEhelp/moonorbit.html' },
      { text: 'NASA, Supermoons', url: 'https://science.nasa.gov/moon/supermoons/' },
    ],
  },
  {
    diagram: 'tides',
    title: 'What makes tides',
    text: 'The Moon pulls harder on the near side of the Earth than on the far side. The difference stretches the oceans. The Sun does the same at a little under half the strength, and the two add up at new and full moon.',
    note: 'Not to scale. The bulges are greatly exaggerated, and coastlines and sea floors change real tides.',
    explore: { mode: 'orbit', text: 'See where the Moon stands in Orbit' },
    sources: [
      { text: 'NASA, Tides', url: 'https://science.nasa.gov/moon/tides/' },
      { text: 'NOAA, What Causes Tides?', url: 'https://oceanservice.noaa.gov/education/tutorial_tides/tides02_cause.html' },
    ],
  },
  {
    diagram: 'eclipses',
    title: 'When eclipses happen',
    text: 'A lunar eclipse needs a full moon close to the plane of the Earth’s orbit. The Moon’s path is tilted by about 5°, so most full moons pass above or below the shadow.',
    note: 'Not to scale. A Moon that misses usually passes much farther from the shadow.',
    explore: { mode: 'eclipse', text: 'Follow one in Eclipse' },
    sources: [
      { text: 'NASA, Moon Eclipses', url: 'https://science.nasa.gov/moon/eclipses/' },
      { text: 'NASA, Five Millennium Catalog of Lunar Eclipses', url: 'https://eclipse.gsfc.nasa.gov/LEcat5/LEcatalog.html' },
    ],
  },
]

/** Mean values. The distance and phase of a date come from Astronomy Engine instead. */
export const MOON_FACTS: readonly { term: string; value: string }[] = [
  { term: 'Width', value: '3,475 km' },
  { term: 'Average distance', value: '384,400 km' },
  { term: 'One orbit', value: '27.3 days' },
  { term: 'New moon to new moon', value: '29.5 days' },
  { term: 'Gravity', value: '17% of Earth’s' },
  { term: 'Surface temperature', value: '−173 to 127 °C' },
]

export const FACT_SOURCES: readonly Source[] = [
  { text: 'NASA, Moon Fact Sheet', url: 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html' },
  { text: 'NASA, Moon Facts', url: 'https://science.nasa.gov/moon/facts/' },
]

export const ASTROLOGY_SOURCES: readonly Source[] = [
  { text: 'Carlson, A double-blind test of astrology, Nature 318 (1985)', url: 'https://doi.org/10.1038/318419a0' },
]
