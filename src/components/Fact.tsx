import type { ReactNode } from 'react'
import { formatInstantDate, formatInstantTime } from '../format'

export function Facts({ children }: { children: ReactNode }) {
  return <dl className="grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-sm tabular-nums">{children}</dl>
}

export function Fact({ term, children }: { term: string; children: ReactNode }) {
  return (
    <>
      <dt className="text-secondary">{term}</dt>
      <dd>{children}</dd>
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
