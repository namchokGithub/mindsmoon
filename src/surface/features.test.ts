import { expect, it } from 'vitest'
import { SURFACE_FEATURES } from './features'

it('gives each feature a name of its own and a place on the Moon', () => {
  expect(new Set(SURFACE_FEATURES.map(({ name }) => name)).size).toBe(SURFACE_FEATURES.length)
  for (const { name, latitude, longitude } of SURFACE_FEATURES) {
    expect(Math.abs(latitude), name).toBeLessThanOrEqual(90)
    expect(Math.abs(longitude), name).toBeLessThanOrEqual(180)
  }
})

it('places landings where the IAU put the names given to those sites', () => {
  // IAU Gazetteer: Statio Tranquillitatis, Guang Han Gong, Statio Tianhe, Tianchuan, Tianjiang and Shiv Shakti
  const named: Record<string, [number, number]> = {
    'Apollo 11': [0.6741, 23.4732],
    'Chang’e 3': [44.1184, -19.5123],
    'Chang’e 4': [-45.45, 177.6],
    'Chang’e 5': [43.06, -51.92],
    'Chang’e 6': [-41.63, -153.98],
    'Chandrayaan-3': [-69.3734, 32.3198],
  }
  for (const [name, [latitude, longitude]] of Object.entries(named)) {
    const site = SURFACE_FEATURES.find((feature) => feature.name === name)!
    expect(Math.abs(site.latitude - latitude), name).toBeLessThan(0.02)
    expect(Math.abs(site.longitude - longitude), name).toBeLessThan(0.02)
  }
})

it('places landforms where the IAU Gazetteer has them, on both sides', () => {
  const published: Record<string, [number, number]> = {
    Tycho: [-43.3, 348.78],
    'Mare Crisium': [16.18, 59.1],
    'Oceanus Procellarum': [20.67, 303.32],
    'Mare Humorum': [-24.48, 321.43],
    'Mare Orientale': [-19.87, 265.33],
    Tsiolkovskiy: [-20.38, 128.97],
    Korolev: [-4.19, 202.59],
    'Mons Hadley': [26.69, 4.12],
  }
  for (const [name, [latitude, longitude]] of Object.entries(published)) {
    const landform = SURFACE_FEATURES.find((feature) => feature.name === name)!
    expect(landform.latitude, name).toBeCloseTo(latitude, 1)
    expect((landform.longitude + 360) % 360, name).toBeCloseTo(longitude, 1)
  }
})
