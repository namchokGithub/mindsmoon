import { useMemo, useState, type ReactNode } from 'react'
import { localInstant, MAX_YEAR, MIN_YEAR, type CalendarDate } from '../astronomy/calendar-date'
import { getDayPhase, getMoonState } from '../astronomy/moon'
import { formatDate, formatDistance, formatIllumination } from '../format'
import { DateField } from './DateField'
import { MoonDisc } from './MoonDisc'
import { Sheet } from './Sheet'

interface CompareSheetProps {
  selected: CalendarDate
  today: CalendarDate
  thai: boolean
  onClose: () => void
}

export function CompareSheet({ selected, today, thai, onClose }: CompareSheetProps) {
  const [first, setFirst] = useState(selected)
  const [second, setSecond] = useState(today)
  const a = useMoon(first)
  const b = useMoon(second)
  const nearer = Math.round(Math.abs(a.state.distanceKm - b.state.distanceKm) / 100) * 100
  return (
    <Sheet title="Compare Moons" onClose={onClose}>
      {[
        { label: 'First date', value: first, onChange: setFirst },
        { label: 'Second date', value: second, onChange: setSecond },
      ].map((field) => (
        <div key={field.label} className="flex items-center">
          <span className="w-24 text-sm text-secondary">{field.label}</span>
          <DateField {...field} minYear={MIN_YEAR} maxYear={MAX_YEAR} thai={thai} />
        </div>
      ))}
      <div className="my-5 grid grid-cols-2 gap-4 text-center text-sm">
        {[
          { date: first, noon: a.noon },
          { date: second, noon: b.noon },
        ].map(({ date, noon }, i) => (
          <figure key={i}>
            <MoonDisc moment={noon} className="mx-auto w-full max-w-44" />
            <figcaption className="mt-2">{formatDate(date)}</figcaption>
          </figure>
        ))}
      </div>
      <table className="w-full table-fixed text-left text-sm tabular-nums">
        <caption className="sr-only">Both Moons at noon</caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">{formatDate(first)}</th>
            <th scope="col">{formatDate(second)}</th>
          </tr>
        </thead>
        <Row term="Phase" values={[a.name, b.name]} />
        <Row term="Illumination" values={[formatIllumination(a.state.illumination), formatIllumination(b.state.illumination)]} />
        <Row term="Moon age" values={[`${a.state.ageDays.toFixed(1)} days`, `${b.state.ageDays.toFixed(1)} days`]} />
        <Row term="Distance" values={[formatDistance(a.state.distanceKm), formatDistance(b.state.distanceKm)]} />
      </table>
      <p className="mt-4 text-xs text-secondary">
        {nearer > 0 &&
          `The ${a.state.distanceKm < b.state.distanceKm ? 'first' : 'second'} Moon is ${formatDistance(nearer)} nearer. `}
        Both at noon in your browser’s timezone, drawn at the same size.
      </p>
    </Sheet>
  )
}

function useMoon(date: CalendarDate) {
  return useMemo(() => {
    const noon = localInstant(date, 12)
    return { noon, name: getDayPhase(date).name, state: getMoonState(noon) }
  }, [date])
}

function Row({ term, values }: { term: string; values: readonly [ReactNode, ReactNode] }) {
  return (
    <tbody>
      <tr>
        <th scope="rowgroup" colSpan={2} className="pt-2 font-normal text-secondary">
          {term}
        </th>
      </tr>
      <tr>
        {values.map((value, i) => (
          <td key={i} className="pr-2">
            {value}
          </td>
        ))}
      </tr>
    </tbody>
  )
}
