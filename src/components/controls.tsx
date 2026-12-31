import type { ReactNode } from 'react'

interface IconButtonProps {
  label: string
  /** SVG path in a 16 by 16 box. */
  icon: string
  disabled?: boolean
  /** Aligns the hover tooltip to the right edge so it does not overflow a narrow column. */
  tooltipEnd?: boolean
  /** For the one main action of a group. */
  filled?: boolean
  onClick: () => void
}

export const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'm6 3 5 5-5 5',
  zoomIn: 'M8 3v10M3 8h10',
  zoomOut: 'M3 8h10',
  play: 'M5 3v10l8-5z',
  pause: 'M5.5 3v10M10.5 3v10',
  stepBack: 'M4 3v10M12 3 7 8l5 5',
  stepForward: 'M12 3v10M4 3l5 5-5 5',
  close: 'm4 4 8 8M12 4l-8 8',
  greatest: 'm8 3 5 5-5 5-5-5z',
  reset: 'M3 8a5 5 0 1 0 1.700-3.700M3 2.500v3h3',
  swap: 'M3 5.5h10m0 0L10.5 3M13 5.5 10.5 8M13 10.5H3m0 0L5.5 8M3 10.5 5.5 13',
}

export function IconButton({ label, icon, disabled, tooltipEnd, filled, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      // Stays focusable, so reaching the end of the range does not drop keyboard focus.
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`${tooltipEnd ? 'tooltip-end' : 'tooltip'} group/icon grid size-9 shrink-0 place-items-center rounded-full pocket:size-11 text-primary transition-colors hover:bg-elevated hover:text-highlight aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent pocket:active:bg-elevated`}
    >
      {filled ? (
        <span className="grid size-10 place-items-center rounded-full bg-primary text-background transition-colors group-active/icon:bg-highlight [&_path]:fill-current">
          <Icon path={icon} />
        </span>
      ) : (
        <Icon path={icon} />
      )}
    </button>
  )
}

/** Points down, and up while the button around it is expanded. */
export function Chevron({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 16 16"
      aria-hidden="true"
      className={`size-3 shrink-0 fill-none stroke-current transition-transform motion-reduce:transition-none ${className}`}
      strokeWidth="1.75"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <path d="m3 6 5 5 5-5" />
    </svg>
  )
}

export function Icon({ path }: { path: string }) {
  return (
    <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d={path} />
    </svg>
  )
}

interface TextButtonProps {
  /** For a button that stays on, such as a filter. */
  pressed?: boolean
  disabled?: boolean
  onClick: () => void
  children: ReactNode
}

export function TextButton({ pressed, disabled, onClick, children }: TextButtonProps) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      // Stays focusable, like IconButton.
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="h-9 shrink-0 rounded-full px-3 pocket:h-11 @max-[18rem]:px-1.5 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight aria-pressed:text-highlight aria-pressed:ring-2 aria-pressed:ring-accent aria-pressed:ring-inset aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"
    >
      {children}
    </button>
  )
}

interface TabsProps<T extends string> {
  label: string
  /** Null while none of the views is in use. */
  value: T | null
  options: readonly { value: T; text: string }[]
  /** A filled pill in place of an underline. */
  pill?: boolean
  onChange: (value: T) => void
}

/** A choice between views that are all visible at once. */
export function Tabs<T extends string>({ label, value, options, pill, onChange }: TabsProps<T>) {
  const shape = pill ? 'h-8 rounded-full px-4 pocket:h-11' : 'h-9 border-b-2 px-2 whitespace-nowrap pocket:h-11 pocket:min-w-11 @max-[19.5rem]:px-1 pocket:landscape:max-[37.5rem]:px-1.5'
  const on = pill ? 'bg-primary text-background' : 'border-accent text-highlight'
  const off = pill ? 'text-secondary hover:text-highlight' : 'border-transparent text-secondary hover:text-highlight'
  return (
    <div role="group" aria-label={label} className={pill ? 'flex rounded-full bg-surface p-1 pocket:bg-background pocket:p-0 in-[dialog]:bg-background' : 'flex'}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={value === option.value}
          onClick={() => onChange(option.value)}
          className={`${shape} text-sm font-medium transition-colors ${value === option.value ? on : off}`}
        >
          {option.text}
        </button>
      ))}
    </div>
  )
}

interface SwitchProps {
  checked: boolean
  onChange: (checked: boolean) => void
  children: ReactNode
}

export function Switch({ checked, onChange, children }: SwitchProps) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={checked}
      onClick={() => onChange(!checked)}
      className="group flex h-9 items-center gap-2 pocket:h-11 text-left text-sm text-primary transition-colors hover:text-highlight"
    >
      <span
        aria-hidden="true"
        className="flex h-5 w-9 shrink-0 rounded-full bg-border p-0.5 transition-colors group-aria-checked:bg-accent"
      >
        <span className="size-4 rounded-full bg-highlight transition-transform group-aria-checked:translate-x-4" />
      </span>
      {children}
    </button>
  )
}
