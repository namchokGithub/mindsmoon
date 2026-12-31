import { describe, expect, it } from 'vitest'
import { placeLabels, type LabelRequest } from './label-layout'

const area = { left: 0, right: 300, top: 0, bottom: 300 }
const at = (x: number, y: number, side: LabelRequest['side'] = null): LabelRequest => ({ x, y, width: 60, side })

describe('placeLabels', () => {
  it('puts a lone label to the right, and to the left at the right edge', () => {
    expect(placeLabels([at(100, 100)], area, 9)).toEqual(['right'])
    expect(placeLabels([at(280, 100)], area, 9)).toEqual(['left'])
  })

  it('moves a later label out of the way of an earlier one', () => {
    const [first, second] = placeLabels([at(100, 100), at(100, 112)], area, 9)
    expect(first).toBe('right')
    expect(second).not.toBe('right')
    expect(second).not.toBeNull()
  })

  it('does not cover another marker', () => {
    expect(placeLabels([at(100, 100), at(130, 100)], area, 9)[0]).toBe('left')
  })

  it('leaves out what has no room, the last requests first', () => {
    const crowd = Array.from({ length: 12 }, () => at(150, 150))
    const sides = placeLabels(crowd, area, 9)
    expect(sides[0]).toBe('right')
    expect(sides.at(-1)).toBeNull()
  })

  it('keeps the side it had, and no more labels than allowed', () => {
    expect(placeLabels([at(100, 100, 'below'), at(100, 250)], area, 1)).toEqual(['below', null])
  })
})
