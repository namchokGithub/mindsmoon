/** How long the view takes between the welcome and the explorer. */
export const FLIGHT_SECONDS = 2.4

/** Slow at both ends. Takes and gives a share from 0 to 1. */
const easeInOut = (share: number) => share * share * share * (share * (share * 6 - 15) + 10)

/**
 * The share of the remaining way to cover in the frame that ends at `elapsed`. Relative to what is
 * left, so that anything which moves a step closer each frame can follow it.
 */
export function flightStep(elapsed: number, frameSeconds: number, duration: number): number {
  const before = easeInOut(Math.min(Math.max(elapsed - frameSeconds, 0) / duration, 1))
  const after = easeInOut(Math.min(elapsed / duration, 1))
  return after === 1 ? 1 : (after - before) / (1 - before)
}
