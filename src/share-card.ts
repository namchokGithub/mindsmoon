import { toCalendarDate } from './astronomy/calendar-date'
import { getDayPhase, getMoonOrientation, getMoonState } from './astronomy/moon'
import { formatDate, formatDistance, formatIllumination, formatInstantTime } from './format'
import { drawDisc, loadSurface } from './moon-disc'
import { toViewFrame } from './viewer/view-frame'

export type CardTemplate = 'minimal' | 'scientific' | 'cinematic'
export type CardAspect = '1:1' | '4:5' | '9:16' | '16:9'

export interface CardOptions {
  readonly template: CardTemplate
  readonly aspect: CardAspect
  readonly showInfo: boolean
  readonly showStars: boolean
  readonly showTime: boolean
  /** Optional custom eyebrow text (e.g. for Birthday Postcards). */
  readonly eyebrow?: string
}

export const DEFAULT_CARD_OPTIONS: CardOptions = {
  template: 'minimal',
  aspect: '4:5',
  showInfo: true,
  showStars: true,
  showTime: true,
}

export const CARD_DIMENSIONS: Record<CardAspect, { readonly width: number; readonly height: number }> = {
  '1:1': { width: 1080, height: 1080 },
  '4:5': { width: 1080, height: 1350 },
  '9:16': { width: 1080, height: 1920 },
  '16:9': { width: 1920, height: 1080 },
}

export const CARD = CARD_DIMENSIONS['4:5']

/** High-resolution offscreen Moon disc cached per moment so preview edits redraw in milliseconds. */
const MASTER_MOON_SIZE = 900

let cachedMoon: { time: number; canvas: HTMLCanvasElement } | null = null

async function getMoonCanvas(moment: Date): Promise<HTMLCanvasElement> {
  const time = moment.getTime()
  if (cachedMoon && cachedMoon.time === time) return cachedMoon.canvas
  const surface = await loadSurface()
  const moon = document.createElement('canvas')
  moon.width = moon.height = MASTER_MOON_SIZE
  const ctx = moon.getContext('2d')!
  const image = ctx.createImageData(MASTER_MOON_SIZE, MASTER_MOON_SIZE)
  drawDisc(image.data, MASTER_MOON_SIZE, surface, toViewFrame(getMoonOrientation(moment)))
  ctx.putImageData(image, 0, 0)
  cachedMoon = { time, canvas: moon }
  return moon
}

function getShortTimeZone(moment: Date): string {
  try {
    const parts = new Intl.DateTimeFormat('en-GB', { timeZoneName: 'short' }).formatToParts(moment)
    return parts.find((p) => p.type === 'timeZoneName')?.value ?? ''
  } catch {
    return ''
  }
}

/** The same font stacks as the page. */
function readFonts() {
  const style = getComputedStyle(document.documentElement)
  const stack = (name: string) => style.getPropertyValue(`--moon-font-${name}`).trim() || 'sans-serif'
  return { display: stack('display'), body: stack('body') }
}

interface Palette {
  background: string
  surface: string
  border: string
  highlight: string
  primary: string
  secondary: string
}

function readPalette(): Palette {
  const style = getComputedStyle(document.documentElement)
  const token = (name: string, fallback: string) => style.getPropertyValue(`--moon-${name}`).trim() || fallback
  return {
    background: token('background', '#080a10'),
    surface: token('surface', '#11141d'),
    border: token('border', '#282d3a'),
    highlight: token('highlight', '#f0f2f5'),
    primary: token('primary', '#c8cdd5'),
    secondary: token('secondary', '#8a94a6'),
  }
}

function drawStars(ctx: CanvasRenderingContext2D, width: number, height: number, palette: Palette, count: number) {
  ctx.save()
  ctx.fillStyle = palette.primary
  for (let i = 1; i <= count; i++) {
    // Deterministic quasirandom spread so one moment always renders identically.
    const x = ((i * 0.7548776662) % 1) * width
    const y = ((i * 0.5698402909) % 1) * height
    const size = i % 11 === 0 ? 2.6 : i % 4 === 0 ? 1.8 : 1.2
    ctx.globalAlpha = 0.08 + 0.36 * ((i * 0.618034) % 1)
    ctx.beginPath()
    ctx.arc(x, y, size * 0.5, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

function drawTrackedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  tracking: number,
  align: 'left' | 'center' | 'right' = 'center',
) {
  if (tracking === 0) {
    ctx.textAlign = align
    ctx.fillText(text, x, y)
    return
  }
  const chars = Array.from(text)
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const totalWidth = widths.reduce((sum, w) => sum + w, 0) + tracking * Math.max(chars.length - 1, 0)
  let cursor = align === 'center' ? x - totalWidth / 2 : align === 'right' ? x - totalWidth : x
  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i]!, cursor, y)
    cursor += widths[i]! + tracking
  }
}

/**
 * Draws the Lunar Postcard onto `canvas` at its current logical resolution (`width x height`).
 * Used for both the live preview and full-resolution PNG exports so they match identically.
 */
export async function drawCard(
  canvas: HTMLCanvasElement,
  moment: Date,
  options: CardOptions = DEFAULT_CARD_OPTIONS,
): Promise<void> {
  const { display, body } = readFonts()
  // A canvas draws with whatever is there and never redraws, so the fonts come first.
  const [moon] = await Promise.all([
    getMoonCanvas(moment),
    document.fonts.load(`600 48px ${display}`, options.eyebrow),
    document.fonts.load(`400 32px ${body}`, options.eyebrow),
  ])

  const dims = CARD_DIMENSIONS[options.aspect]
  const scale = canvas.width / dims.width
  const width = dims.width
  const height = dims.height
  const isLandscape = options.aspect === '16:9'
  const isTall = options.aspect === '9:16'
  const isSquare = options.aspect === '1:1'

  const ctx = canvas.getContext('2d')!
  ctx.save()
  ctx.setTransform(scale, 0, 0, scale, 0, 0)
  ctx.imageSmoothingEnabled = true
  ctx.imageSmoothingQuality = 'high'

  const palette = readPalette()
  const date = toCalendarDate(moment)
  const phase = getDayPhase(date)
  const state = getMoonState(moment)
  const dateText = formatDate(date)
  const tz = getShortTimeZone(moment)
  const timeText = tz ? `${formatInstantTime(moment)} ${tz}` : formatInstantTime(moment)
  const illuminationText = formatIllumination(state.illumination)
  const ageText = `${state.ageDays.toFixed(1)} d`
  const distanceText = formatDistance(state.distanceKm)

  // Deep Space backdrop
  ctx.fillStyle = palette.background
  ctx.fillRect(0, 0, width, height)

  if (options.showStars) {
    const starCount = isLandscape ? 190 : isTall ? 210 : 150
    drawStars(ctx, width, height, palette, starCount)
  }

  // Compute Moon placement based on aspect ratio and template
  let moonSize: number
  let moonCenterX: number
  let moonCenterY: number

  if (isLandscape) {
    moonSize = options.template === 'minimal' && !options.showInfo && !options.showTime ? 760 : 680
    const hasSideText = options.showInfo || options.showTime || options.template === 'cinematic'
    moonCenterX = hasSideText ? width * 0.34 : width * 0.5
    moonCenterY = height * 0.5
  } else if (isTall) {
    moonSize = 800
    moonCenterX = width / 2
    moonCenterY = options.template === 'cinematic' ? height * 0.43 : height * 0.42
  } else if (isSquare) {
    moonSize = options.template === 'scientific' ? 620 : 660
    moonCenterX = width / 2
    moonCenterY = options.template === 'scientific' ? height * 0.385 : options.showInfo || options.showTime ? height * 0.41 : height * 0.47
  } else {
    // 4:5 portrait
    moonSize = options.template === 'scientific' ? 720 : 760
    moonCenterX = width / 2
    moonCenterY = height * 0.41
  }

  // Subtle template atmospheric / structural accents behind the Moon
  if (options.template === 'cinematic') {
    const glow = ctx.createRadialGradient(
      moonCenterX,
      moonCenterY,
      moonSize * 0.32,
      moonCenterX,
      moonCenterY,
      moonSize * 0.85,
    )
    glow.addColorStop(0, 'rgba(200, 205, 213, 0.085)')
    glow.addColorStop(0.55, 'rgba(138, 148, 166, 0.03)')
    glow.addColorStop(1, 'rgba(8, 10, 16, 0)')
    ctx.fillStyle = glow
    ctx.fillRect(0, 0, width, height)
  } else if (options.template === 'scientific') {
    // Subtle astronomical plate hairline border & corner ticks
    const pad = 52
    ctx.save()
    ctx.strokeStyle = palette.border
    ctx.globalAlpha = 0.65
    ctx.lineWidth = 1.5
    ctx.strokeRect(pad, pad, width - pad * 2, height - pad * 2)

    // Delicate orbital reference circle around the Moon
    ctx.globalAlpha = 0.3
    ctx.setLineDash([4, 8])
    ctx.beginPath()
    ctx.arc(moonCenterX, moonCenterY, moonSize * 0.54, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }

  // Draw the Moon disc as primary visual focus
  ctx.drawImage(moon, moonCenterX - moonSize / 2, moonCenterY - moonSize / 2, moonSize, moonSize)

  // Typography & metadata per template
  if (isLandscape) {
    const textX = width * 0.64
    const align: 'left' | 'center' = options.showInfo || options.showTime || options.template === 'cinematic' ? 'left' : 'center'
    const anchorX = align === 'left' ? textX : width / 2

    if (options.template === 'cinematic') {
      ctx.font = `500 22px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, (options.eyebrow ?? 'A MOMENT IN TIME').toUpperCase(), anchorX, height * 0.34, 6, align)
    } else if (options.eyebrow && options.template === 'minimal') {
      ctx.font = `500 20px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, options.eyebrow.toUpperCase(), anchorX, height * 0.34, 5, align)
    }

    if (options.template === 'scientific') {
      ctx.font = `500 20px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, 'LUNAR EPHEMERIS · EARTH VIEW', anchorX, height * 0.3, 4, align)
    }

    ctx.textAlign = align
    const dateSize = options.template === 'cinematic' ? 68 : 62
    ctx.font = `600 ${dateSize}px ${display}`
    // The longest dates shrink to the margin that the branding keeps.
    const room = align === 'left' ? width - 88 - anchorX : width - 176
    const fit = Math.min(1, room / ctx.measureText(dateText).width)
    ctx.font = `600 ${dateSize * fit}px ${display}`
    ctx.fillStyle = palette.highlight
    ctx.fillText(dateText, anchorX, options.template === 'scientific' ? height * 0.39 : height * 0.44)

    let cursorY = options.template === 'scientific' ? height * 0.46 : height * 0.51
    if (options.showInfo) {
      ctx.font = `400 34px ${display}`
      ctx.fillStyle = palette.primary
      ctx.fillText(phase.name, anchorX, cursorY)
      cursorY += 48

      if (options.template === 'scientific') {
        ctx.save()
        ctx.strokeStyle = palette.border
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(anchorX, cursorY - 12)
        ctx.lineTo(anchorX + 500, cursorY - 12)
        ctx.stroke()
        ctx.restore()

        const metrics = [
          { label: 'ILLUMINATION', val: illuminationText },
          { label: 'MOON AGE', val: ageText },
          { label: 'DISTANCE', val: distanceText },
        ]
        cursorY += 28
        metrics.forEach((item, idx) => {
          const colX = anchorX + idx * 175
          ctx.font = `500 17px ${body}`
          ctx.fillStyle = palette.secondary
          drawTrackedText(ctx, item.label, colX, cursorY, 2, 'left')
          ctx.textAlign = 'left'
          ctx.font = `600 28px ${display}`
          ctx.fillStyle = palette.highlight
          ctx.fillText(item.val, colX, cursorY + 36)
        })
        cursorY += 86
      } else {
        ctx.font = `400 28px ${body}`
        ctx.fillStyle = palette.secondary
        ctx.fillText(`${illuminationText} illuminated`, anchorX, cursorY)
        cursorY += 42
      }
    }

    if (options.showTime) {
      ctx.textAlign = align
      ctx.font = `400 26px ${body}`
      ctx.fillStyle = palette.secondary
      ctx.fillText(timeText, anchorX, cursorY)
    }

    ctx.font = `500 22px ${display}`
    ctx.fillStyle = palette.secondary
    drawTrackedText(ctx, 'MINDSMOON', width - 88, height - 76, 5, 'right')
  } else {
    // Portrait (4:5, 9:16) and Square (1:1) centered composition
    const topEyebrowY = isTall ? 150 : isSquare ? 82 : 104
    const contentStartY = isTall
      ? height * 0.69
      : isSquare
        ? height * (options.template === 'scientific' ? 0.735 : 0.785)
        : height * 0.745
    const brandingY = height - (isSquare ? (options.template === 'scientific' ? 72 : 46) : isTall ? 92 : 68)

    if (options.template === 'cinematic') {
      ctx.font = `500 ${isSquare ? 20 : 22}px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, (options.eyebrow ?? 'A MOMENT IN TIME').toUpperCase(), width / 2, topEyebrowY, 7, 'center')
    } else if (options.template === 'scientific') {
      ctx.font = `500 19px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, 'LUNAR EPHEMERIS · EARTH VIEW', width / 2, topEyebrowY, 5, 'center')
    } else if (options.eyebrow) {
      ctx.font = `500 ${isSquare ? 18 : 20}px ${body}`
      ctx.fillStyle = palette.secondary
      drawTrackedText(ctx, options.eyebrow.toUpperCase(), width / 2, topEyebrowY, 5, 'center')
    }

    ctx.textAlign = 'center'
    ctx.font = `600 ${isSquare ? 54 : options.template === 'cinematic' ? 68 : 62}px ${display}`
    ctx.fillStyle = palette.highlight
    ctx.fillText(dateText, width / 2, contentStartY)

    let cursorY = contentStartY + (isSquare ? 44 : 52)

    if (options.showInfo) {
      if (options.template === 'scientific') {
        ctx.font = `400 ${isSquare ? 28 : 34}px ${display}`
        ctx.fillStyle = palette.primary
        ctx.fillText(phase.name, width / 2, cursorY)

        const ruleY = cursorY + (isSquare ? 24 : 32)
        ctx.save()
        ctx.strokeStyle = palette.border
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.moveTo(width * 0.14, ruleY)
        ctx.lineTo(width * 0.86, ruleY)
        ctx.stroke()
        ctx.restore()

        const metrics = [
          { label: 'ILLUMINATION', val: illuminationText },
          { label: 'MOON AGE', val: ageText },
          { label: 'DISTANCE', val: distanceText },
        ]
        const metricLabelY = ruleY + (isSquare ? 32 : 42)
        const metricValueY = metricLabelY + (isSquare ? 32 : 38)
        const span = width * 0.72
        const startX = width * 0.14 + span / 6
        metrics.forEach((item, idx) => {
          const cx = startX + (idx * span) / 3
          ctx.font = `500 ${isSquare ? 15 : 17}px ${body}`
          ctx.fillStyle = palette.secondary
          drawTrackedText(ctx, item.label, cx, metricLabelY, 2.5, 'center')
          ctx.textAlign = 'center'
          ctx.font = `600 ${isSquare ? 24 : 28}px ${display}`
          ctx.fillStyle = palette.highlight
          ctx.fillText(item.val, cx, metricValueY)
        })
        cursorY = metricValueY + (isSquare ? 36 : 48)
      } else {
        ctx.font = `400 ${isSquare ? 28 : 34}px ${display}`
        ctx.fillStyle = palette.primary
        ctx.fillText(`${phase.name}  ·  ${illuminationText} lit`, width / 2, cursorY)
        cursorY += isSquare ? 36 : 44
      }
    }

    if (options.showTime) {
      ctx.textAlign = 'center'
      ctx.font = `400 ${isSquare ? 22 : 26}px ${body}`
      ctx.fillStyle = palette.secondary
      ctx.fillText(timeText, width / 2, cursorY)
    }

    ctx.font = `500 ${isSquare ? 19 : 22}px ${display}`
    ctx.fillStyle = palette.secondary
    drawTrackedText(ctx, 'MINDSMOON', width / 2, brandingY, 6, 'center')
  }

  ctx.restore()
}

/** Renders a full-resolution PNG Blob independently of any preview canvas size. */
export async function renderCardPng(moment: Date, options: CardOptions): Promise<Blob> {
  const { width, height } = CARD_DIMENSIONS[options.aspect]
  const exportCanvas = document.createElement('canvas')
  exportCanvas.width = width
  exportCanvas.height = height
  await drawCard(exportCanvas, moment, options)
  return await new Promise<Blob>((resolve, reject) => {
    exportCanvas.toBlob((blob) => {
      if (blob) resolve(blob)
      else reject(new Error('Could not encode PNG image.'))
    }, 'image/png')
  })
}
