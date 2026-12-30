import { useId, useLayoutEffect, useRef, type ReactNode } from 'react'
import { IconButton, ICONS } from './controls'

interface SheetProps {
  title: string
  /** Wider desktop drawer for side-by-side layouts such as Compare Moons. */
  wide?: boolean
  /** When false, children manage their own internal scrolling (e.g. fixed header + scrollable timeline). */
  scroll?: boolean
  onClose: () => void
  children: ReactNode
}

/** A panel over the side of the page, or the bottom on phones, so the Moon stays in sight. */
export function Sheet({ title, wide = false, scroll = true, onClose, children }: SheetProps) {
  const id = useId()
  const dialog = useRef<HTMLDialogElement>(null)
  // A layout effect closes the dialog while it is still in the page, which returns focus to its button.
  useLayoutEffect(() => {
    const element = dialog.current!
    element.showModal()
    return () => element.close()
  }, [])
  return (
    <dialog
      ref={dialog}
      aria-labelledby={id}
      data-wide={wide ? '' : undefined}
      onCancel={(event) => {
        event.preventDefault()
        onClose()
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose()
      }}
      className="sheet"
    >
      <div className="flex max-h-full flex-col">
        <div className="flex shrink-0 items-center justify-between py-2 pr-2 pl-5">
          <h2 id={id} className="text-lg font-semibold tracking-tight">
            {title}
          </h2>
          <IconButton label="Close" icon={ICONS.close} onClick={onClose} />
        </div>
        <div
          className={
            scroll
              ? 'relative min-h-0 flex-1 overflow-y-auto overscroll-contain px-5 pb-5'
              : 'relative flex min-h-0 flex-1 flex-col overflow-hidden'
          }
        >
          {children}
        </div>
      </div>
    </dialog>
  )
}
