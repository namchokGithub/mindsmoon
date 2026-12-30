import { expect, it } from 'vitest'
import { flightStep } from './flight'
import { toWelcomeFrame, turnFrame, type ViewFrame } from './view-frame'

const TURN = 2 * Math.PI

it('arrives at the same time and passes the same points at any frame rate', () => {
  const fly = (frames: number, until = frames) => {
    let position = 10
    for (let i = 1; i <= until; i++) position += (20 - position) * flightStep((i * 2) / frames, 2 / frames, 2)
    return position
  }
  for (const frames of [10, 60, 144]) {
    expect(fly(frames)).toBe(20)
    expect(fly(frames, frames / 2)).toBeCloseTo(15, 9)
  }
})

it('turns to and from the welcome without a jump, on any phase', () => {
  for (let sunAzimuth = -3.1; sunAzimuth <= 3.1; sunAzimuth += 0.2) {
    const frame: ViewFrame = { pitch: 0.1, yaw: 0.05, sunAzimuth, sunElevation: 0.02, roll: 0 }
    const welcome = toWelcomeFrame(frame)
    expect(welcome.sunAzimuth).toBeCloseTo(toWelcomeFrame({ ...frame, sunAzimuth: 0 }).sunAzimuth, 9)
    // The Sun is fixed to the Moon, so both turn by the same angle all the way.
    for (const step of [0.25, 0.5, 1]) {
      const between = turnFrame(welcome, frame, step)
      const apart = between.sunAzimuth - between.yaw - (frame.sunAzimuth - frame.yaw)
      expect(Math.abs(apart - Math.round(apart / TURN) * TURN)).toBeLessThan(1e-9)
    }
  }
})
