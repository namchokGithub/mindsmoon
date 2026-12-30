import { useMemo } from 'react'
import { SIGN_TRADITIONS } from '../astrology'
import {
  getSunPassage,
  getZodiacPositions,
  SIGN_DEGREES,
  toSignPosition,
  TROPICAL_SIGNS,
  type EclipticPosition,
} from '../astronomy/zodiac'
import { formatAngle, formatInstantDate } from '../format'
import type { ChosenSign } from '../modes'
import { Switch, TextButton } from './controls'
import { Fact, Facts } from './Fact'

interface ZodiacPanelProps {
  moment: Date
  astrology: boolean
  chosen: ChosenSign
  onChoose: (sign: ChosenSign) => void
  onAstrologyChange: (astrology: boolean) => void
}

export default function ZodiacPanel({ moment, astrology, chosen, onChoose, onAstrologyChange }: ZodiacPanelProps) {
  const { moon, sun } = getZodiacPositions(moment)
  const moonSign = toSignPosition(moon.longitude).sign
  return (
    <>
      <Facts>
        <Body name="Moon" position={moon} signs={astrology} />
        <Body name="Sun" position={sun} signs={astrology} />
      </Facts>
      <p className="mt-3 text-sm text-primary">
        {astrology ? (
          <>
            The outer ring holds the tropical signs, twelve equal parts counted from the March equinox. The inner ring
            holds the real constellations. The Earth’s axis has drifted since the signs were named, so the two no longer
            match.
          </>
        ) : (
          <>
            The ring shows the constellations that the Sun’s yearly path crosses, by their official boundaries. There
            are thirteen, of unequal width. Degrees count from the March equinox.
          </>
        )}
      </p>
      {astrology && <Tradition sign={chosen ?? moonSign} moment={moment} moonHere={(chosen ?? moonSign) === moonSign} />}
      {astrology && (
        <div className="-ml-3">
          <TextButton disabled={chosen === null} onClick={() => onChoose(null)}>Follow the Moon</TextButton>
        </div>
      )}
      <div className="mt-2">
        <Switch checked={astrology} onChange={onAstrologyChange}>
          Show signs and astrology
        </Switch>
      </div>
    </>
  )
}

function Body({ name, position, signs }: { name: string; position: EclipticPosition; signs: boolean }) {
  const { sign, degrees } = toSignPosition(position.longitude)
  return (
    <>
      {signs && (
        <Fact term={`${name} in sign`}>
          {sign} <span className="text-secondary">{formatAngle(degrees)}</span>
        </Fact>
      )}
      <Fact term={signs ? 'Ecliptic longitude' : `${name}, longitude`}>{formatAngle(position.longitude)}</Fact>
      <Fact term="Constellation">{position.constellation}</Fact>
    </>
  )
}

function Tradition({ sign, moment, moonHere }: { sign: keyof typeof SIGN_TRADITIONS; moment: Date; moonHere: boolean }) {
  const { element, quality, moon } = SIGN_TRADITIONS[sign]
  const time = moment.getTime()
  const { enters, leaves } = useMemo(() => getSunPassage(sign, new Date(time)), [sign, time])
  const start = TROPICAL_SIGNS.indexOf(sign) * SIGN_DEGREES
  return (
    <section aria-label={`About ${sign}`} className="mt-4 border-t border-border pt-3">
      <h3 className="font-medium">{sign}</h3>
      <p className="text-sm text-secondary tabular-nums">
        {start}° to {start + SIGN_DEGREES}°. The Sun is here from {formatInstantDate(enters)} to {formatInstantDate(leaves)}.
      </p>
      <div className="mt-3 rounded-xl bg-elevated px-4 py-3 text-sm">
        <h4 className="font-medium">Traditional belief, not science</h4>
        <p className="mt-1 text-primary">
          Western astrology calls {sign} a {quality.toLowerCase()} {element.toLowerCase()} sign. It links{' '}
          {moonHere ? 'the Moon’s place on this date' : 'the Moon in this sign'} with {moon}.
        </p>
        <p className="mt-2 text-xs text-secondary">Studies have found no evidence that positions in the sky shape character or events.</p>
      </div>
    </section>
  )
}
