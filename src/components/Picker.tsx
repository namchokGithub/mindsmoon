import * as m from 'motion/react-m'
import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'

interface PickerOption<T> {
  value: T
  text: string
  /** Used on the closed trigger, where a steady width keeps its neighbours in place. */
  shortText?: string
}

interface PickerProps<T> {
  label: string
  value: T
  options: readonly PickerOption<T>[]
  columns: number
  /** Opens upward, for pickers at the bottom of the page. */
  up?: boolean
  onChange: (value: T) => void
}

const TYPING_PAUSE_MS = 800

/**
 * A select whose options open as a grid. Focus stays on the trigger, following the ARIA select-only
 * combobox pattern. The grid is placed in the nearest positioned ancestor.
 */
export function Picker<T extends string | number>({ label, value, options, columns, up, onChange }: PickerProps<T>) {
  const id = useId()
  const root = useRef<HTMLDivElement>(null)
  const trigger = useRef<HTMLButtonElement>(null)
  const list = useRef<HTMLDivElement>(null)
  const typed = useRef({ text: '', at: 0 })
  /** Index of the highlighted option, or null while closed. */
  const [active, setActive] = useState<number | null>(null)
  const open = active !== null
  const selectedIndex = options.findIndex((option) => option.value === value)

  useEffect(() => {
    if (!open) return
    const box = list.current!
    const selected = box.querySelector<HTMLElement>('[aria-selected="true"]')!
    box.scrollTop = selected.offsetTop - (box.clientHeight - selected.offsetHeight) / 2
    box.scrollIntoView({ block: 'nearest' })
    const closeOutside = (event: PointerEvent) => {
      if (!root.current!.contains(event.target as Node)) setActive(null)
    }
    document.addEventListener('pointerdown', closeOutside)
    return () => document.removeEventListener('pointerdown', closeOutside)
  }, [open])

  const highlight = (index: number) => {
    const next = Math.min(Math.max(index, 0), options.length - 1)
    setActive(next)
    list.current?.children[next]?.scrollIntoView({ block: 'nearest' })
  }

  const choose = (index: number) => {
    setActive(null)
    onChange(options[index]!.value)
  }

  const findTyped = (key: string): number => {
    const now = Date.now()
    const text = now - typed.current.at > TYPING_PAUSE_MS ? key : typed.current.text + key
    typed.current = { text, at: now }
    return options.findIndex((option) => option.text.toLowerCase().startsWith(text.toLowerCase()))
  }

  const onKeyDown = (event: KeyboardEvent) => {
    if (event.metaKey || event.ctrlKey || event.altKey) return
    const { key } = event
    if (active === null) {
      if (key === 'ArrowDown' || key === 'ArrowUp') {
        event.preventDefault()
        setActive(selectedIndex)
      }
      return
    }
    const moves: Record<string, number> = {
      ArrowLeft: active - 1,
      ArrowRight: active + 1,
      ArrowUp: active - columns,
      ArrowDown: active + columns,
      Home: 0,
      End: options.length - 1,
    }
    if (key in moves) {
      event.preventDefault()
      const target = moves[key]!
      // Moving vertically off the grid stays put instead of jumping to a corner.
      if (target >= 0 && target < options.length) highlight(target)
    } else if (key === 'Enter' || key === ' ') {
      event.preventDefault()
      choose(active)
    } else if (key === 'Escape') {
      // Keeps a surrounding dialog open.
      event.preventDefault()
      setActive(null)
    } else if (key.length === 1) {
      const match = findTyped(key)
      if (match >= 0) highlight(match)
    }
  }

  return (
    <div ref={root}>
      <button
        ref={trigger}
        type="button"
        role="combobox"
        aria-label={label}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-activedescendant={open ? `${id}-${active}` : undefined}
        onClick={() => {
          // Safari does not focus a clicked button.
          trigger.current!.focus()
          setActive(open ? null : selectedIndex)
        }}
        onBlur={() => setActive(null)}
        onKeyDown={onKeyDown}
        className={`flex h-9 min-w-16 items-center justify-between gap-1 rounded-lg px-1.5 font-medium transition-colors hover:bg-elevated sm:px-2 pocket:h-11 pocket:min-w-11 pocket:px-1.5 pocket:text-sm @max-[19.5rem]:gap-0.5 @max-[19.5rem]:px-1 pocket:justify-center ${open ? 'bg-elevated' : ''}`}
      >
        {options[selectedIndex]!.shortText ?? options[selectedIndex]!.text}
        <svg
          viewBox="0 0 16 16"
          aria-hidden="true"
          className={`size-3 fill-none stroke-secondary transition-transform @max-[18rem]:hidden ${open ? 'rotate-180' : ''}`}
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        >
          <path d="m3 6 5 5 5-5" />
        </svg>
      </button>
      {open && (
        <m.div
          ref={list}
          id={id}
          role="listbox"
          aria-label={label}
          initial={{ opacity: 0, y: up ? 4 : -4 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.15 }}
          // Keeps focus on the trigger while an option or the scrollbar is pressed.
          onMouseDown={(event) => event.preventDefault()}
          style={{ gridTemplateColumns: `repeat(${columns}, minmax(0, 1fr))` }}
          className={`absolute left-0 z-20 grid max-h-64 w-full max-w-80 min-w-32 gap-1 overflow-y-auto overscroll-contain rounded-xl border border-border bg-surface p-2 ${
            up ? 'bottom-10 pocket:bottom-11 pocket:max-w-none' : 'top-10 scroll-mb-28 pocket:top-12 pocket:scroll-mb-4'
          }`}
        >
          {options.map((option, index) => (
            <div
              key={option.value}
              id={`${id}-${index}`}
              role="option"
              aria-selected={index === selectedIndex}
              onClick={() => choose(index)}
              onPointerMove={() => index !== active && setActive(index)}
              className={`grid h-9 cursor-pointer place-items-center rounded-lg text-sm pocket:h-11 ${
                index === active ? 'bg-elevated text-highlight' : 'text-primary'
              } ${index === selectedIndex ? 'ring-2 ring-accent ring-inset' : ''}`}
            >
              {option.text}
            </div>
          ))}
        </m.div>
      )}
    </div>
  )
}
