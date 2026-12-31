import * as m from 'motion/react-m'
import { useEffect, useId, useRef, useState, type ComponentType, type KeyboardEvent } from 'react'
import { MoreIcon, type IconProps } from './icons'

interface MoreMenuProps<T extends string> {
  items: readonly { sheet: T; text: string; Icon: ComponentType<IconProps> }[]
  onChoose: (item: T) => void
  className: string
}

/** The tools that a phone has no room for in its header. */
export function MoreMenu<T extends string>({ items, onChoose, className }: MoreMenuProps<T>) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const menu = useRef<HTMLDivElement>(null)
  const [open, setOpen] = useState(false)

  useEffect(() => {
    if (!open) return
    menu.current!.querySelector('button')!.focus()
    const closeOutside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const onKeyDown = (event: KeyboardEvent) => {
    const buttons = [...menu.current!.querySelectorAll('button')]
    const at = buttons.indexOf(document.activeElement as HTMLButtonElement)
    const targets: Record<string, number> = { ArrowDown: at + 1, ArrowUp: at - 1, Home: 0, End: -1 }
    const target = targets[event.key]
    if (target !== undefined) {
      event.preventDefault()
      buttons.at(target % buttons.length)!.focus()
    } else if (event.key === 'Escape') {
      event.preventDefault()
      setOpen(false)
      trigger.current!.focus()
    } else if (event.key === 'Tab') setOpen(false)
  }

  return (
    <div ref={root} className="relative hidden pocket:block">
      <button
        ref={trigger}
        type="button"
        aria-label="More tools"
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        onClick={() => setOpen((was) => !was)}
        className={className}
      >
        <MoreIcon />
      </button>
      {open && (
        <m.div
          ref={menu}
          id={id}
          role="menu"
          aria-label="More tools"
          onKeyDown={onKeyDown}
          initial={{ opacity: 0, y: -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          className="absolute top-full right-1 z-20 min-w-44 rounded-xl border border-border bg-surface p-1.5"
        >
          {items.map(({ sheet, text, Icon }) => (
            <button
              key={sheet}
              type="button"
              role="menuitem"
              tabIndex={-1}
              // Opens the tool, also when it was clicked before. See the Space key in App.tsx.
              data-keeps-space=""
              onClick={() => {
                // The panel gives focus back to what had it, and this item is about to go.
                trigger.current!.focus()
                setOpen(false)
                onChoose(sheet)
              }}
              className="flex h-11 w-full items-center gap-3 rounded-lg px-3 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight focus-visible:-outline-offset-2"
            >
              <Icon />
              {text}
            </button>
          ))}
        </m.div>
      )}
    </div>
  )
}
