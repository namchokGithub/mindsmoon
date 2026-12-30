import textureUrl from './assets/moon-color-2k.avif'
import type { ViewFrame } from './viewer/view-frame'

/** An equirectangular map with longitude zero in the middle, as RGBA bytes. */
export interface SurfaceMap {
  readonly data: Uint8ClampedArray
  readonly width: number
  readonly height: number
}

export async function loadImage(url: string): Promise<HTMLImageElement> {
  const image = new Image()
  image.src = url
  await image.decode()
  return image
}

/** `drawDisc` takes the nearest pixel, so a small picture looks smoother when it is enlarged here. */
export function readPixels(image: HTMLImageElement, enlarge = 1): SurfaceMap {
  const canvas = document.createElement('canvas')
  canvas.width = image.naturalWidth * enlarge
  canvas.height = image.naturalHeight * enlarge
  const context = canvas.getContext('2d', { willReadFrequently: true })!
  context.drawImage(image, 0, 0, canvas.width, canvas.height)
  return context.getImageData(0, 0, canvas.width, canvas.height)
}

let surface: Promise<SurfaceMap> | undefined

/** The lunar surface as pixels, loaded once. A failed load is tried again on the next call. */
export function loadSurface(): Promise<SurfaceMap> {
  surface ??= loadImage(textureUrl)
    .then((image) => readPixels(image))
    .catch((error: unknown) => {
      surface = undefined
      throw error
    })
  return surface
}

const EARTHSHINE = 0.03
/** Brings the map's midtones up to the brightness of the 3D Moon. */
const SUNLIGHT = 1.35

/**
 * Draws the Moon into a square of RGBA pixels without WebGL, lit like the 3D Moon but without
 * relief. Browsers limit WebGL contexts, so every small or exported Moon uses this instead.
 */
export function drawDisc(pixels: Uint8ClampedArray, size: number, map: SurfaceMap, frame: ViewFrame): void {
  const { pitch, yaw, sunAzimuth, sunElevation, roll } = frame
  const [sinPitch, cosPitch, sinRoll, cosRoll] = [Math.sin(pitch), Math.cos(pitch), Math.sin(roll), Math.cos(roll)]
  const sunX = Math.cos(sunElevation) * Math.sin(sunAzimuth)
  const sunY = Math.sin(sunElevation)
  const sunZ = Math.cos(sunElevation) * Math.cos(sunAzimuth)
  const radius = size / 2 - 1

  for (let row = 0; row < size; row++) {
    for (let column = 0; column < size; column++) {
      const right = (column + 0.5 - size / 2) / radius
      const up = (size / 2 - row - 0.5) / radius
      const edge = Math.hypot(right, up)
      const coverage = Math.min((1 - edge) * radius + 0.5, 1)
      if (coverage <= 0) continue

      const x = right * cosRoll - up * sinRoll
      const y = right * sinRoll + up * cosRoll
      const z = Math.sqrt(Math.max(1 - edge * edge, 0))
      const latitude = Math.asin(Math.min(Math.max(y * cosPitch + z * sinPitch, -1), 1))
      const longitude = Math.atan2(x, z * cosPitch - y * sinPitch) - yaw
      const u = (((longitude / (2 * Math.PI) + 0.5) % 1) + 1) % 1
      const mapColumn = Math.min(Math.floor(u * map.width), map.width - 1)
      const mapRow = Math.min(Math.floor((0.5 - latitude / Math.PI) * map.height), map.height - 1)

      const toSun = x * sunX + y * sunY + z * sunZ
      const lit = Math.max(toSun, 0)
      const lunar = (2 * lit) / Math.max(lit + z, 0.05)
      const light = SUNLIGHT * (0.6 * lunar + 0.4 * lit) + EARTHSHINE * (0.5 - 0.5 * sunZ) * z
      const target = (row * size + column) * 4
      const source = (mapRow * map.width + mapColumn) * 4
      // The map holds display values. A power of 1/2.2 applies the light as if to linear ones.
      const gain = Math.pow(light, 1 / 2.2)
      for (let channel = 0; channel < 3; channel++) {
        pixels[target + channel] = map.data[source + channel]! * gain
      }
      pixels[target + 3] = 255 * coverage
    }
  }
}
