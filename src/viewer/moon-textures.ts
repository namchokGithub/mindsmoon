import color2k from '../assets/moon-color-2k.avif'
import color4k from '../assets/moon-color-4k.avif'
import previewUrl from '../assets/moon-color-512.webp?inline'
import normal2k from '../assets/moon-normal-2k.avif'
import normal4k from '../assets/moon-normal-4k.avif'
import { loadImage, readPixels, type SurfaceMap } from '../moon-disc'

/** Pictures of the lunar surface at one level of detail. Kept free of three.js, which loads later. */
export interface MoonSurface {
  readonly color: HTMLImageElement
  /** Null for a smooth surface. */
  readonly normal: HTMLImageElement | null
}

export type Detail = '2k' | '4k'

const FILES: Record<Detail, readonly [color: string, normal: string]> = {
  '2k': [color2k, normal2k],
  '4k': [color4k, normal4k],
}

export interface Preview {
  readonly surface: MoonSurface
  readonly map: SurfaceMap
}

let preview: Promise<Preview> | undefined

/** A small surface that comes with the script, so it needs no request and cannot fail to download. */
export function loadPreview(): Promise<Preview> {
  preview ??= loadImage(previewUrl).then((color) => ({ surface: { color, normal: null }, map: readPixels(color, 3) }))
  return preview
}

const loaded = new Map<Detail, MoonSurface>()

/** The best surface downloaded so far on this page. */
export function bestLoaded(): MoonSurface | null {
  return loaded.get('4k') ?? loaded.get('2k') ?? null
}

/**
 * Downloads both pictures of a level, once per page. Progress is the share of bytes received, or
 * null when the server does not say how many there are.
 */
export async function loadDetail(
  detail: Detail,
  signal: AbortSignal,
  onProgress: (share: number | null) => void,
): Promise<MoonSurface> {
  const known = loaded.get(detail)
  if (known) return known
  const downloads = FILES[detail].map(() => ({ received: 0, total: null as number | null }))
  let failed = false
  const [color, normal] = await Promise.all(
    FILES[detail].map(async (url, i) => {
      const blob = await download(url, signal, (received, total) => {
        downloads[i] = { received, total }
        if (!failed) onProgress(shareReceived(downloads))
      })
      const source = URL.createObjectURL(blob)
      return loadImage(source).finally(() => URL.revokeObjectURL(source))
    }),
  ).catch((error: unknown) => {
    // The other download may still be running.
    failed = true
    throw error
  })
  const surface = { color: color!, normal: normal! }
  loaded.set(detail, surface)
  return surface
}

export function shareReceived(downloads: readonly { received: number; total: number | null }[]): number | null {
  let [received, total] = [0, 0]
  for (const part of downloads) {
    if (part.total === null) return null
    received += part.received
    total += part.total
  }
  return received / total
}

export async function download(
  url: string,
  signal: AbortSignal,
  onBytes: (received: number, total: number | null) => void,
): Promise<Blob> {
  const response = await fetch(url, { signal })
  if (!response.ok || !response.body) throw new Error(`${url} answered ${response.status}`)
  // The length of a compressed answer counts other bytes than the ones that arrive here.
  const length = response.headers.has('Content-Encoding') ? 0 : Number(response.headers.get('Content-Length'))
  const total = length > 0 ? length : null
  const parts: Uint8Array<ArrayBuffer>[] = []
  let received = 0
  const reader = response.body.getReader()
  for (;;) {
    const { done, value } = await reader.read()
    if (done) break
    parts.push(value)
    received += value.length
    onBytes(received, total)
  }
  return new Blob(parts, { type: response.headers.get('Content-Type') ?? '' })
}

/** The first level is about 370 kB. Slower than this, the second would take most of a minute or more. */
const FAST_MS = 3000

/** Whether the finest pictures are worth their size, from how long the ones before them took. */
export function deservesFinest(tookMs: number, wideScreen: boolean, saveData: boolean): boolean {
  return wideScreen && !saveData && tookMs < FAST_MS
}
