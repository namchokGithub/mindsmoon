import { useId } from 'react'
import { chooseEclipse, isDuring, stageAt } from '../astronomy/eclipse'
import { getSkyPosition } from '../astronomy/observer'
import { describeEclipse, formatDuration, formatInstantDate, formatInstantTime } from '../format'
import type { Place } from '../places'
import { CONTACTS } from './eclipse-contacts'
import { ContactMark } from './EclipseChart'
import { Fact, Facts } from './Fact'

const EXPLANATIONS = {
  penumbral: 'The Moon crosses only the penumbra, where the Earth hides part of the Sun. It dims so little that many people notice nothing.',
  partial: 'Part of the Moon crosses the umbra, where the Earth hides all of the Sun. That part goes dark.',
  total: 'The whole Moon crosses the umbra. Light bent through the Earth’s air often turns it copper red. That colour depends on the air on the day and cannot be calculated, so the red here is only an illustration.',
}

interface EclipsePanelProps {
  moment: Date
  place: Place | null
  onMoment: (moment: Date) => void
}

export default function EclipsePanel({ moment, place, onMoment }: EclipsePanelProps) {
  const { shown } = chooseEclipse(moment)
  const during = isDuring(shown, moment)
  const { minutes } = shown
  return (
    <>
      <h3 className="type-heading">{describeEclipse(shown.type)}</h3>
      <p className="mb-3 text-sm text-secondary">
        {during
          ? `${stageAt(shown, moment)} stage at ${formatInstantTime(moment)}`
          : `${shown.peak > moment ? 'The next one is' : 'The last one before 2101 was'} on ${formatInstantDate(shown.peak)}. The Moon is outside the shadow now, so it is drawn faintly.`}
      </p>
      <ol aria-label="Calculated times" className="-mx-2 mb-3">
        {shown.contacts.map(({ kind, time }) => {
          const current = time.getTime() === moment.getTime()
          const ahead = during && time > moment
          const color = kind === 'greatest' ? 'text-solar' : kind.startsWith('penumbral') ? 'text-penumbra' : 'text-umbra'
          return (
            <li key={kind}>
              <button
                type="button"
                aria-current={current || undefined}
                onClick={() => onMoment(time)}
                className={`flex h-8 w-full pocket:h-11 items-center gap-2 rounded-lg px-2 text-sm transition-colors hover:bg-elevated hover:text-highlight ${ahead ? 'text-secondary' : 'text-primary'} ${current ? 'ring-2 ring-accent' : ''}`}
              >
                <svg viewBox="-6 -6 12 12" aria-hidden="true" className={`size-3 shrink-0 ${color}`}>
                  <ContactMark kind={kind} />
                </svg>
                <span className={`w-8 text-left type-stat ${color}`}>{CONTACTS[kind].code}</span>
                {CONTACTS[kind].name}
                <span className="ml-auto text-secondary">{formatInstantTime(time)}</span>
              </button>
            </li>
          )
        })}
      </ol>
      <Facts>
        <Fact term="In penumbra">{formatDuration(minutes.penumbral)}</Fact>
        {minutes.partial > 0 && <Fact term="In umbra">{formatDuration(minutes.partial)}</Fact>}
        {minutes.total > 0 && <Fact term="Total">{formatDuration(minutes.total)}</Fact>}
        <Fact term="Depth in umbra">
          {shown.umbralMagnitude > 0 ? `${shown.umbralMagnitude.toFixed(2)} Moon widths` : 'Does not touch it'}
        </Fact>
        {place && during && (
          <Fact term={`From ${place.name}`} text>
            {getSkyPosition(moment, place.coordinates).altitude > 0 ? 'Moon is up' : 'Moon is below the horizon'}
          </Fact>
        )}
      </Facts>
      <p className="mt-3 text-sm text-primary">{EXPLANATIONS[shown.type]}</p>
      <Legend total={minutes.total > 0} />
      <ShadowSchematic />
      <p className="mt-3 text-xs text-secondary">
        The scale around the drawing counts position angles from north through east. Times are predictions, good to about two minutes. When the Moon only grazes a shadow, they can be off by several more.
      </p>
    </>
  )
}

/** What is calculated in the drawing, and what only illustrates it. */
function Legend({ total }: { total: boolean }) {
  return (
    <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-3 gap-y-2 text-xs text-secondary">
      <dt className="font-medium text-primary">Calculated</dt>
      <dd>
        To scale, as seen from the centre of the Earth with north up: <Swatch className="bg-penumbra" /> penumbra,{' '}
        <Swatch className="bg-umbra" /> umbra, <Swatch className="bg-primary" /> the Moon and its path, and all contacts.
      </dd>
      <dt className="font-medium text-primary">Approximate</dt>
      <dd>The colours of the two shadows and how bright the Moon looks{total ? ', with its red light in the umbra' : ''}.</dd>
    </dl>
  )
}

function Swatch({ className }: { className: string }) {
  return <span aria-hidden="true" className={`inline-block size-2 rounded-full ${className}`} />
}

/** Why there are two shadows. Sizes and distances are invented, and the caption says so. */
function ShadowSchematic() {
  const id = useId()
  return (
    <figure className="mt-4">
      <svg viewBox="0 0 300 120" role="img" aria-labelledby={id} className="w-full">
        <path d="M150 46 300 0V120L150 74Z" className="fill-elevated" />
        <path d="M150 46 300 58V62L150 74Z" className="fill-border" />
        <g className="fill-none stroke-secondary/70" strokeWidth="0.75">
          <path d="M26 36 150 46 300 58M26 84 150 74 300 62" />
          <path d="M26 84 150 46 300 0M26 36 150 74 300 120" strokeDasharray="3 2" />
        </g>
        <circle cx="26" cy="60" r="24" className="fill-highlight" />
        <circle cx="150" cy="60" r="14" className="fill-secondary" />
        <circle cx="222" cy="60" r="4" className="fill-primary" />
        <g className="fill-primary text-figure-sm" textAnchor="middle">
          <text x="26" y="63.5" className="fill-background">Sun</text>
          <text x="150" y="63.5" className="fill-background text-figure-xs">Earth</text>
          <text x="222" y="80">Moon</text>
          <text x="262" y="50">Umbra</text>
          <text x="262" y="100">Penumbra</text>
        </g>
      </svg>
      <figcaption id={id} className="mt-1 text-xs text-secondary">
        Schematic, not to scale. The Sun is wider than the Earth, so the full shadow narrows and a half shadow surrounds
        it.
      </figcaption>
    </figure>
  )
}
