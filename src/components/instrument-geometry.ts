/** Half the width of the round drawings, the zodiac wheel and the eclipse. Every radius is in the same units. */
export const HALF = 220
export const FRAME = { outer: 218.5, inner: 207.5 }

/** Angle 0 is at the left and grows counterclockwise, as longitudes do on traditional charts. */
export function point(longitude: number, radius: number): [x: number, y: number] {
  const angle = (longitude * Math.PI) / 180
  return [-Math.cos(angle) * radius, Math.sin(angle) * radius]
}

export const at = (longitude: number, radius: number) => point(longitude, radius).map((value) => value.toFixed(2)).join(' ')

export const translate = ([x, y]: readonly [number, number]) => `translate(${x.toFixed(2)} ${y.toFixed(2)})`

export function ringPath(from: number, to: number, { inner, outer }: { inner: number; outer: number }): string {
  const large = to - from > 180 ? 1 : 0
  return `M${at(from, outer)}A${outer} ${outer} 0 ${large} 0 ${at(to, outer)}L${at(to, inner)}A${inner} ${inner} 0 ${large} 1 ${at(from, inner)}Z`
}

export function spokePath(longitude: number, from: number, to: number): string {
  return `M${at(longitude, from)}L${at(longitude, to)}`
}

/** Whether a longitude is in the lower half, where text has to run the other way to stay upright. */
const isBelow = (longitude: number) => ((longitude % 360) + 360) % 360 < 180

/** A line for text along a ring, centred on a longitude. `size` is that of the text, to centre it on the radius. */
export function textArc(longitude: number, radius: number, size: number): string {
  const below = isBelow(longitude)
  const line = radius + (below ? 0.35 : -0.35) * size
  const [from, to] = below ? [longitude - 45, longitude + 45] : [longitude + 45, longitude - 45]
  return `M${at(from, line)}A${line} ${line} 0 0 ${below ? 0 : 1} ${at(to, line)}`
}

/** The turn in degrees that puts short text along the ring. */
export function textTurn(longitude: number): number {
  return 90 - longitude + (isBelow(longitude) ? 0 : 180)
}

/** A wave around a ring. Two of them, out of step, make the braid that engravers call guilloche. */
export function wavePath(radius: number, height: number, waves: number, phase: number): string {
  const steps = waves * 12
  const points = Array.from({ length: steps }, (_, i) => {
    const turn = i / steps
    return at(turn * 360, radius + height * Math.sin(2 * Math.PI * (turn * waves + phase)))
  })
  return `M${points.join('L')}Z`
}

/** Marks of one length on a scale, every so many degrees, leaving out those that a longer mark covers. */
export function ticksPath(every: number, from: number, to: number, except = Infinity): string {
  return Array.from({ length: 360 / every }, (_, i) => i * every)
    .filter((degree) => degree % except !== 0 || except === Infinity)
    .map((degree) => spokePath(degree, from, to))
    .join('')
}
