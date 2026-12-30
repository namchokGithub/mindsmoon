import { useCallback, useEffect, useState } from 'react'
import { bestLoaded, deservesFinest, loadDetail, loadPreview, type MoonSurface, type Preview } from '../viewer/moon-textures'

export type DetailState =
  | { readonly status: 'loading'; /** Share of the bytes received, when known. */ readonly progress: number | null }
  | { readonly status: 'loaded' }
  | { readonly status: 'failed' }

const LOADING: DetailState = { status: 'loading', progress: null }

/** How long the first download took. Later ones come from memory and say nothing about the connection. */
let tookMs: number | null = null

/** As fast as from the browser's cache, where the finest pictures are worth waiting for. */
const INSTANT_MS = 200

/** The small surface at once, then finer ones in the background while `enabled`. */
export function useMoonSurface(enabled: boolean) {
  const [preview, setPreview] = useState<Preview | null>(null)
  const [fine, setFine] = useState<MoonSurface | null>(bestLoaded)
  const [detail, setDetail] = useState<DetailState>(() => (fine ? { status: 'loaded' } : LOADING))
  /** Good enough to show. Nothing finer is about to arrive. */
  const [complete, setComplete] = useState(fine !== null)
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let current = true
    void loadPreview().then((loaded) => current && setPreview(loaded))
    return () => {
      current = false
    }
  }, [])

  useEffect(() => {
    if (!enabled) return
    const controller = new AbortController()
    const { signal } = controller
    const load = async () => {
      const started = performance.now()
      await loadDetail('2k', signal, (progress) => {
        if (!signal.aborted) setDetail({ status: 'loading', progress })
      })
      if (signal.aborted) return
      setFine(bestLoaded())
      setDetail({ status: 'loaded' })
      const { connection } = navigator as Navigator & { connection?: { saveData?: boolean } }
      const wide = window.matchMedia('(min-width: 48rem)').matches
      tookMs ??= performance.now() - started
      if (!deservesFinest(tookMs, wide, connection?.saveData === true)) return
      if (tookMs > INSTANT_MS) setComplete(true)
      // The Moon already looks right, so this step stays quiet, even when it fails.
      const finest = await loadDetail('4k', signal, () => {}).catch(() => null)
      if (finest && !signal.aborted) setFine(finest)
    }
    load()
      .catch(() => {
        if (!signal.aborted) setDetail({ status: 'failed' })
      })
      .finally(() => {
        if (!signal.aborted) setComplete(true)
      })
    return () => controller.abort()
  }, [enabled, attempt])

  const retry = useCallback(() => {
    setDetail(LOADING)
    setAttempt((count) => count + 1)
  }, [])
  return { preview, surface: fine ?? preview?.surface ?? null, complete, detail, retry }
}
