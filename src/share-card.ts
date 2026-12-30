import { toCalendarDate } from './astronomy/calendar-date'
import { getDayPhase, getMoonOrientation, getMoonState } from './astronomy/moon'
import { formatDate, formatIllumination, formatInstantTime } from './format'
import { drawDisc, loadSurface } from './moon-disc'
import { toViewFrame } from './viewer/view-frame'

export const CARD = { width: 1080, height: 1350 }
const MOON = { size: 820, top: 110 }
const FONT = "'Instrument Sans Variable', system-ui, sans-serif"

/** Draws the picture for a moment. Everything happens in this browser. */
export async function drawCard(canvas: HTMLCanvasElement, moment: Date): Promise<void> {
  const [surface] = await Promise.all([loadSurface(), document.fonts.load(`600 48px ${FONT}`)])
  const context = canvas.getContext('2d')!
  const token = (name: string) => getComputedStyle(document.documentElement).getPropertyValue(`--moon-${name}`).trim()
  const { width, height } = CARD
  context.fillStyle = token('background')
  context.fillRect(0, 0, width, height)

  context.fillStyle = token('primary')
  for (let i = 1; i <= 160; i++) {
    // Even spread without a random source, so one moment always gives one picture.
    const x = ((i * 0.7548776662) % 1) * width
    const y = ((i * 0.5698402909) % 1) * height
    context.globalAlpha = 0.1 + 0.4 * ((i * 0.618034) % 1)
    context.fillRect(x, y, 2, 2)
  }
  context.globalAlpha = 1

  const moon = document.createElement('canvas')
  moon.width = moon.height = MOON.size
  const moonContext = moon.getContext('2d')!
  const image = moonContext.createImageData(MOON.size, MOON.size)
  drawDisc(image.data, MOON.size, surface, toViewFrame(getMoonOrientation(moment)))
  moonContext.putImageData(image, 0, 0)
  context.drawImage(moon, (width - MOON.size) / 2, MOON.top)

  const date = toCalendarDate(moment)
  const write = (text: string, y: number, weight: number, size: number, color: string) => {
    context.font = `${weight} ${size}px ${FONT}`
    context.fillStyle = token(color)
    context.fillText(text, width / 2, y)
  }
  context.textAlign = 'center'
  write(formatDate(date), 1040, 600, 72, 'highlight')
  write(`${getDayPhase(date).name}, ${formatIllumination(getMoonState(moment).illumination)} lit`, 1110, 400, 42, 'primary')
  write(`at ${formatInstantTime(moment)}`, 1165, 400, 32, 'secondary')
  write('MindsMoon', 1275, 600, 36, 'primary')
}
