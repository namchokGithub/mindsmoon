import { useId, useLayoutEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react'
import { usePocket } from '../use-pocket'
import { useReducedMotion } from '../use-reduced-motion'
import { IconButton, ICONS } from './controls'
import { useVerticalDrag, type Release } from './use-vertical-drag'

/** Shares of the window height. */
const DEFAULT_SNAPS = [0.62, 0.94]
/** Pulled down by this share of its lowest height, a sheet closes. */
const DISMISS_SHARE = 0.25
/** Time for the sheet to leave, as in index.css. */
const LEAVE_MS = 280

interface SheetProps {
  title: string
  /** Wider desktop drawer for side-by-side layouts such as Compare Moons. */
  wide?: boolean
  /** Covers the whole window of a phone. */
  full?: boolean
  /** The heights that a sheet at the bottom of a phone can rest at, lowest first. It opens at the first. */
  snaps?: readonly number[]
  /** When false, children manage their own internal scrolling (e.g. fixed header + scrollable timeline). */
  scroll?: boolean
  /** Actions that stay in sight under the content. For phones: elsewhere they belong in the content. */
  footer?: ReactNode
  onClose: () => void
  children: ReactNode
}

/** A panel over the side of the page, or the bottom on phones, so the Moon stays in sight. */
export function Sheet({ title, wide = false, full = false, snaps = DEFAULT_SNAPS, scroll = true, footer, onClose, children }: SheetProps) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  const pocket = usePocket()
  const animate = !useReducedMotion()
  const rises = pocket === 'portrait' && !full
  const [snap, setSnap] = useState(0)
  // A layout effect closes the dialog while it is still in the page, which returns focus to its button.
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])

  const leaving = useRef(false)
  const leave = () => {
    if (leaving.current) return
    if (pocket !== 'portrait' || !animate) {
      onClose()
      return
    }
    leaving.current = true
    dialog.current!.dataset.leaving = ''
    setTimeout(onClose, LEAVE_MS)
  }

  const heightAt = (index: number) => `${snaps[index]! * 100}dvh`
  const settle = (index: number) => {
    const { style } = dialog.current!
    style.setProperty('--sheet', heightAt(index))
    style.removeProperty('--pull')
    setSnap(index)
  }
  const startHeight = useRef(0)
  const drag = useVerticalDrag({
    enabled: rises,
    onStart: () => {
      startHeight.current = dialog.current!.offsetHeight
      dialog.current!.dataset.dragging = ''
    },
    // Written straight to the element, because React has nothing to draw for it.
    onMove: (down) => {
      const { style } = dialog.current!
      const [lowest, highest] = [snaps[0]! * window.innerHeight, snaps.at(-1)! * window.innerHeight]
      const wanted = startHeight.current - down
      style.setProperty('--sheet', `${Math.min(Math.max(wanted, lowest), highest)}px`)
      style.setProperty('--pull', `${Math.max(lowest - wanted, 0)}px`)
    },
    onEnd: (down, release: Release) => {
      delete dialog.current!.dataset.dragging
      const wanted = (startHeight.current - down) / window.innerHeight
      const nearest = snaps.reduce((best, each, i) => (Math.abs(each - wanted) < Math.abs(snaps[best]! - wanted) ? i : best), 0)
      if (release === 'up') settle(Math.min(snap + 1, snaps.length - 1))
      else if (release === 'down' ? snap === 0 || wanted < snaps[0]! : wanted < snaps[0]! * (1 - DISMISS_SHARE)) leave()
      else settle(release === 'down' ? snap - 1 : nearest)
    },
  })
  const onHandleKey = (event: KeyboardEvent) => {
    const step = event.key === 'ArrowUp' ? 1 : event.key === 'ArrowDown' ? -1 : 0
    if (!step) return
    event.preventDefault()
    settle(Math.min(Math.max(snap + step, 0), snaps.length - 1))
  }
  const highest = snap === snaps.length - 1

  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      data-wide={wide ? '' : undefined}
      data-full={full ? '' : undefined}
      onCancel={(event) => {
        event.preventDefault()
        leave()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) leave()
      }}
      style={{ '--sheet': heightAt(snap) } as CSSProperties}
      className="sheet"
    >
      <div className="flex max-h-full flex-col">
        <div
          {...drag}
          className={`relative flex shrink-0 items-center justify-between py-2 pr-2 pl-5 ${rises ? 'touch-none border-b border-border/60 pt-3 pb-1 select-none' : ''}`}
        >
          <h2 id={id} className="type-title">
            {title}
          </h2>
          <IconButton label="Close" icon={ICONS.close} onClick={leave} />
          {rises && (
            <button
              type="button"
              aria-label={highest && snaps.length > 1 ? 'Make the panel lower' : 'Make the panel taller'}
              aria-expanded={highest}
              disabled={snaps.length === 1}
              onClick={() => settle(highest ? 0 : snap + 1)}
              onKeyDown={onHandleKey}
              className="absolute top-0 left-1/2 h-11 w-20 -translate-x-1/2 rounded-lg focus-visible:-outline-offset-2"
            >
              <span aria-hidden="true" className="absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-secondary/60" />
            </button>
          )}
        </div>
        <div
          className={
            scroll
              ? `relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 ${footer ? 'pb-4' : 'pb-safe'} pocket:pt-4`
              : 'relative flex min-h-0 flex-1 flex-col overflow-hidden'
          }
        >
          {children}
        </div>
        {footer && <div className="shrink-0 border-t border-border bg-surface px-5 pt-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">{footer}</div>}
      </div>
    </dialog>
  )
}
