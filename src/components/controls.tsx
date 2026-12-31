import type { ReactNode } from 'react'

interface IconButtonProps {
  label: string
  /** SVG path in a 16 by 16 box. */
  icon: string
  disabled?: boolean
  /** Aligns the hover tooltip to the right edge so it does not overflow a narrow column. */
  tooltipEnd?: boolean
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
  musicOn: 'M2.5 6v4H5l3.500 3V3L5 6zM11 6a3 3 0 0 1 0 4M12.800 4a6 6 0 0 1 0 8',
  musicOff: 'M2.5 6v4H5l3.500 3V3L5 6zM11 6.250l3.500 3.500M14.500 6.250 11 9.750',
  close: 'm4 4 8 8M12 4l-8 8',
  greatest: 'm8 3 5 5-5 5-5-5z',
  events: 'M2.5 4h11v9.500h-11zM2.5 7h11M5.5 2v3M10.5 2v3',
  birthday: 'M2.5 13.500h11v-5h-11zM2.5 11c1.8 1.3 3.7 1.3 5.5 0 1.8 1.3 3.7 1.3 5.5 0M8 8.500v-3M8 3.500v-1',
  compare: 'M9 8A3.25 3.25 0 1 1 2.5 8 3.25 3.25 0 0 1 9 8M8.5 4.900a3.25 3.25 0 1 1 0 6.2',
  learn: 'M8 4.500C6.500 3.300 4.500 3 2.500 3v9.500c2 0 4 .3 5.5 1.500 1.500-1.200 3.500-1.500 5.500-1.500V3c-2 0-4 .3-5.500 1.500zM8 4.500V14',
  reset: 'M3 8a5 5 0 1 0 1.700-3.700M3 2.500v3h3',
  share: 'M8 10V2M5 4.5 8 2l3 2.500M3 8.500v5h10v-5',
  swap: 'M3 5.5h10m0 0L10.5 3M13 5.5 10.5 8M13 10.5H3m0 0L5.5 8M3 10.5 5.5 13',
}

export function IconButton({ label, icon, disabled, tooltipEnd, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      // Stays focusable, so reaching the end of the range does not drop keyboard focus.
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className={`${tooltipEnd ? 'tooltip-end' : 'tooltip'} grid size-9 shrink-0 place-items-center rounded-full text-primary transition-colors hover:bg-elevated hover:text-highlight aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent`}
    >
      <Icon path={icon} />
    </button>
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
      className="h-9 shrink-0 rounded-full px-3 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight aria-pressed:text-highlight aria-pressed:ring-2 aria-pressed:ring-accent aria-pressed:ring-inset aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"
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
  const shape = pill ? 'h-8 rounded-full px-4' : 'h-9 border-b-2 px-2'
  const on = pill ? 'bg-primary text-background' : 'border-accent text-highlight'
  const off = pill ? 'text-secondary hover:text-highlight' : 'border-transparent text-secondary hover:text-highlight'
  return (
    <div role="group" aria-label={label} className={pill ? 'flex rounded-full bg-surface p-1 in-[dialog]:bg-background' : 'flex'}>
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
      className="group flex h-9 items-center gap-2 text-left text-sm text-primary transition-colors hover:text-highlight"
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
