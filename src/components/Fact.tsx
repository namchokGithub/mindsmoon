import type { ReactNode } from 'react'
import { formatInstantDate, formatInstantTime } from '../format'

export function Facts({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm">{children}</dl>
}

interface FactProps {
  term: string
  /** Words rather than a value. */
  text?: boolean
  children: ReactNode
}

export function Fact({ term, text, children }: FactProps) {
  return (
    <>
      <dt className="text-secondary">{term}</dt>
      <dd className={text ? undefined : 'type-stat'}>{children}</dd>
    </>
  )
}

export function Instant({ value }: { value: Date }) {
  return (
    <time dateTime={value.toISOString()}>
      {formatInstantDate(value)} <span className="text-secondary">{formatInstantTime(value)}</span>
    </time>
  )
}
