/** Which side of its marker a label is on. */
export type LabelSide = 'right' | 'left' | 'above' | 'below'

export interface LabelRequest {
  /** The marker, in pixels. */
  readonly x: number
  readonly y: number
  readonly width: number
  /** The side it had before. It keeps that one while it can, so that labels do not jump as the Moon turns. */
  readonly side: LabelSide | null
}

export interface LabelArea {
  readonly left: number
  readonly right: number
  readonly top: number
  readonly bottom: number
}

const SIDES: readonly LabelSide[] = ['right', 'left', 'above', 'below']
const HEIGHT = 16
/** From the middle of a marker to its label beside it, and above or below it. */
const BESIDE = 9
const ACROSS = 7
/** Half the size of a marker. */
const MARKER = 5

function labelBox({ x, y, width }: LabelRequest, side: LabelSide): LabelArea {
  if (side === 'right') return { left: x + BESIDE, right: x + BESIDE + width, top: y - HEIGHT / 2, bottom: y + HEIGHT / 2 }
  if (side === 'left') return { left: x - BESIDE - width, right: x - BESIDE, top: y - HEIGHT / 2, bottom: y + HEIGHT / 2 }
  const top = side === 'above' ? y - ACROSS - HEIGHT : y + ACROSS
  return { left: x - width / 2, right: x + width / 2, top, bottom: top + HEIGHT }
}

const overlap = (a: LabelArea, b: LabelArea) => a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom
const inside = (a: LabelArea, area: LabelArea) =>
  a.left >= area.left && a.right <= area.right && a.top >= area.top && a.bottom <= area.bottom

/**
 * A side for each label where it covers neither another label nor a marker, or null where there is none.
 * Earlier requests win. Up to `limit` labels show.
 */
export function placeLabels(requests: readonly LabelRequest[], area: LabelArea, limit: number): (LabelSide | null)[] {
  const markers = requests.map(({ x, y }) => ({ left: x - MARKER, right: x + MARKER, top: y - MARKER, bottom: y + MARKER }))
  const taken: LabelArea[] = []
  return requests.map((request, own) => {
    if (taken.length >= limit) return null
    const sides = request.side ? [request.side, ...SIDES.filter((side) => side !== request.side)] : SIDES
    for (const side of sides) {
      const box = labelBox(request, side)
      if (!inside(box, area) || taken.some((other) => overlap(box, other))) continue
      if (markers.some((marker, i) => i !== own && overlap(box, marker))) continue
      taken.push(box)
      return side
    }
    return null
  })
}
