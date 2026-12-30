import { expect, it } from 'vitest'
import { getMoonOrientation, getMoonState } from './astronomy/moon'
import { drawDisc, type SurfaceMap } from './moon-disc'
import { toViewFrame } from './viewer/view-frame'

const SIZE = 200
/** White, except for a black square around Mare Crisium at 17° N, 59° E. */
const map: SurfaceMap = (() => {
  const [width, height] = [360, 180]
  const data = new Uint8ClampedArray(width * height * 4).fill(255)
  for (let row = 63; row < 83; row++) for (let column = 229; column < 249; column++) data.fill(0, (row * width + column) * 4, (row * width + column) * 4 + 3)
  return { data, width, height }
})()

function draw(instant: Date, roll = 0) {
  const pixels = new Uint8ClampedArray(SIZE * SIZE * 4)
  drawDisc(pixels, SIZE, map, toViewFrame({ ...getMoonOrientation(instant), roll }))
  return (right: number, up: number) =>
    pixels[(Math.round((0.5 - up / 2) * SIZE) * SIZE + Math.round((0.5 + right / 2) * SIZE)) * 4]!
}

it('lights the side and the share of the disc that the ephemeris gives', () => {
  const firstQuarter = draw(new Date('2026-01-26T04:48Z'))
  expect(firstQuarter(0.8, 0)).toBeGreaterThan(150)
  expect(firstQuarter(-0.8, 0)).toBeLessThan(70)
  const gibbous = new Date('2026-01-30T12:00Z')
  const at = draw(gibbous)
  let lit = 0
  let total = 0
  for (let right = -0.98; right < 0.98; right += 0.02) {
    for (let up = -0.98; up < 0.98; up += 0.02) {
      if (Math.hypot(right, up) > 0.97) continue
      total++
      if (at(right, up) > 70) lit++
    }
  }
  expect(Math.abs(lit / total - getMoonState(gibbous).illumination)).toBeLessThan(0.04)
})

it('puts lunar north up and east on the right, and turns clockwise', () => {
  const full = new Date('2026-01-03T10:03Z')
  const [right, up] = [Math.cos(17 * (Math.PI / 180)) * Math.sin(59 * (Math.PI / 180)), Math.sin(17 * (Math.PI / 180))]
  expect(draw(full)(right, up)).toBe(0)
  expect(draw(full, 90)(up, -right)).toBe(0)
  expect(draw(full, 90)(right, up)).toBeGreaterThan(100)
})
