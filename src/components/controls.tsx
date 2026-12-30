import type { ReactNode } from 'react'

interface IconButtonProps {
  label: string
  /** SVG path in a 16 by 16 box. */
  icon: string
  disabled?: boolean
  onClick: () => void
}

export const ICONS = {
  previous: 'M10 3 5 8l5 5',
  next: 'm6 3 5 5-5 5',
  zoomIn: 'M8 3v10M3 8h10',
  zoomOut: 'M3 8h10',
}

export function IconButton({ label, icon, disabled, onClick }: IconButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      // Stays focusable, so reaching the end of the range does not drop keyboard focus.
      aria-disabled={disabled}
      onClick={disabled ? undefined : onClick}
      className="grid size-9 shrink-0 place-items-center rounded-full text-primary transition-colors hover:bg-elevated hover:text-highlight aria-disabled:cursor-default aria-disabled:opacity-30 aria-disabled:hover:bg-transparent"
    >
      <svg viewBox="0 0 16 16" className="size-4 fill-none stroke-current" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
        <path d={icon} />
      </svg>
    </button>
  )
}

export function TextButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="h-9 shrink-0 rounded-full px-3 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight"
    >
      {children}
    </button>
  )
}

interface SelectProps {
  label: string
  value: number
  options: readonly { value: number; text: string }[]
  onChange: (value: number) => void
}

export function Select({ label, value, options, onChange }: SelectProps) {
  return (
    <select
      aria-label={label}
      value={value}
      onChange={(event) => onChange(Number(event.target.value))}
      className="h-9 appearance-none rounded-lg px-1.5 text-base sm:px-2 font-medium tabular-nums transition-colors hover:bg-elevated"
    >
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.text}
        </option>
      ))}
    </select>
  )
}
