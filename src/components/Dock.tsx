import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { Chevron } from './controls'
import { useVerticalDrag } from './use-vertical-drag'

interface DockProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  /** The selected date, on the handle. */
  date: string
  onToday: () => void
  /** Mounted only while some of it shows, because it is the heaviest part of the page during playback. */
  calendar: ReactNode
  children: ReactNode
}

/** The bottom of a phone: the controls of time, with the calendar in a tray that a finger pulls up. */
export function Dock({ open, onOpenChange, date, onToday, calendar, children }: DockProps) {
  const id = useId()
  const tray = useRef<HTMLDivElement>(null)
  const content = useRef<HTMLDivElement>(null)
  const start = useRef(0)
  const dragging = useRef(false)
  /** Stays while the tray closes. */
  const [mounted, setMounted] = useState(open)
  if (open && !mounted) setMounted(true)

  /** The tray follows its content, which changes with the view and the calendar. Null lets it follow a finger. */
  const settle = (next: boolean) => {
    tray.current!.style.height = next ? `${content.current?.offsetHeight ?? 0}px` : '0px'
    // Without a transition nothing reports the end of it.
    if (!next && tray.current!.offsetHeight === 0) setMounted(false)
  }
  useEffect(() => {
    // A drag mounts the calendar too, and decides on its own when it ends.
    if (!mounted || dragging.current) return
    settle(open)
    if (!open) return
    const observer = new ResizeObserver(() => settle(true))
    observer.observe(content.current!)
    return () => observer.disconnect()
  }, [open, mounted])

  const drag = useVerticalDrag({
    enabled: true,
    onStart: () => {
      dragging.current = true
      start.current = tray.current!.offsetHeight
      tray.current!.style.transition = 'none'
      setMounted(true)
    },
    onMove: (down) => {
      tray.current!.style.height = `${Math.min(Math.max(start.current - down, 0), content.current?.offsetHeight ?? 0)}px`
    },
    onEnd: (_, release) => {
      const element = tray.current!
      const next = release === 'still' ? element.offsetHeight > (content.current?.offsetHeight ?? 0) / 2 : release === 'up'
      element.style.transition = ''
      dragging.current = false
      settle(next)
      onOpenChange(next)
    },
  })

  return (
    <section
      aria-label="Timeline"
      onKeyDown={(event) => {
        if (event.key !== 'Escape' || event.defaultPrevented || !open) return
        onOpenChange(false)
      }}
      className="reveal relative z-10 self-end [--reveal-delay:1.3s] [grid-area:timeline] mr-[calc(-1*max(1rem,env(safe-area-inset-right,0px)))] portrait:-ml-4 landscape:-ml-2"
    >
      <div className="rounded-t-2xl border-t border-border bg-surface px-2 pr-[max(0.5rem,env(safe-area-inset-right,0px))] pb-[calc(0.1875rem+env(safe-area-inset-bottom,0px))] transition-[translate] duration-250 ease-out in-data-covered:translate-y-full motion-reduce:transition-none landscape:border-l">
        <div className="@container">
          {/* The drag belongs to the row and not to the button, which would take the end of it for a click. */}
          <div {...drag} className="relative touch-none">
            <button
              type="button"
              aria-label={`Calendar, ${date}`}
              aria-expanded={open}
              aria-controls={id}
              onClick={() => onOpenChange(!open)}
              // Reaches above the dock, so that a thumb finds it without making the dock taller.
              className="relative flex h-7 w-full items-end justify-center gap-1 rounded-t-2xl text-xs font-medium text-primary before:absolute before:inset-x-0 before:-top-4 before:bottom-0 landscape:aria-expanded:before:top-0 focus-visible:-outline-offset-2"
            >
              <span aria-hidden="true" className="absolute top-1.5 left-1/2 h-1 w-9 -translate-x-1/2 rounded-full bg-secondary/60" />
              <span>{date}</span>
              <Chevron className={`mb-0.5 text-secondary ${open ? '' : 'rotate-180'}`} />
            </button>
            <button
              type="button"
              onClick={onToday}
              className={`absolute right-0 bottom-0 flex h-7 min-w-11 items-end justify-end px-1.5 text-xs font-medium text-secondary transition-colors before:absolute before:inset-0 before:-top-4 hover:text-highlight active:text-highlight focus-visible:-outline-offset-2 ${open ? 'landscape:before:top-0' : ''}`}
            >
              Today
            </button>
          </div>
          <div
            ref={tray}
            id={id}
            inert={!open}
            onTransitionEnd={(event) => {
              if (event.target === event.currentTarget && !open && event.currentTarget.offsetHeight === 0) setMounted(false)
            }}
            className="h-0 max-h-[calc(100dvh-var(--safe-top)-var(--safe-bottom)-var(--head)-var(--dock))] overflow-x-hidden overflow-y-auto overscroll-contain portrait:max-h-[calc(100dvh-var(--safe-top)-var(--safe-bottom)-var(--head)-var(--dock)-1rem)] [scrollbar-width:none] transition-[height] duration-300 ease-out motion-reduce:transition-none"
          >
            {mounted && (
              <div ref={content} className="border-b border-border/60 pt-1 pb-2">
                {calendar}
              </div>
            )}
          </div>
          {children}
        </div>
      </div>
    </section>
  )
}
