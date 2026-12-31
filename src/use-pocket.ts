import { useSyncExternalStore } from 'react'

/** The same window as the `pocket` variant in index.css. */
const pocket = window.matchMedia('(width < 48rem) or ((height < 30rem) and (width < 64rem))')
const portrait = window.matchMedia('(orientation: portrait)')

function subscribe(onChange: () => void): () => void {
  pocket.addEventListener('change', onChange)
  portrait.addEventListener('change', onChange)
  return () => {
    pocket.removeEventListener('change', onChange)
    portrait.removeEventListener('change', onChange)
  }
}

/** How a phone is held, or null on anything larger. For what CSS alone cannot change. */
export function usePocket(): 'portrait' | 'landscape' | null {
  return useSyncExternalStore(subscribe, () => (!pocket.matches ? null : portrait.matches ? 'portrait' : 'landscape'))
}
