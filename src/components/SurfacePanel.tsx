import type { SurfaceView } from '../modes'
import { formatCoordinates } from '../places'
import { SURFACE_FEATURES, type FeatureKind, type SurfaceFeature } from '../surface/features'
import { Switch, TextButton } from './controls'
import { Fact, Facts } from './Fact'
import { FeatureMark } from './FeatureMark'
import { Picker } from './Picker'

const KINDS: readonly { kind: FeatureKind; text: string; single: string }[] = [
  { kind: 'mare', text: 'Seas', single: 'Mare, a lava plain' },
  { kind: 'crater', text: 'Craters', single: 'Impact crater' },
  { kind: 'mountain', text: 'Mountains', single: 'Mountains' },
  { kind: 'landing', text: 'Landings', single: 'Landing site' },
]

const NONE = ''
const OPTIONS = [
  { value: NONE, text: 'No feature' , shortText: 'Find a feature' },
  ...KINDS.flatMap(({ kind }) => SURFACE_FEATURES.filter((feature) => feature.kind === kind)).map(({ name }) => ({
    value: name,
    text: name,
  })),
]

interface SurfacePanelProps {
  view: SurfaceView
  onChange: (change: Partial<SurfaceView>) => void
}

export default function SurfacePanel({ view, onChange }: SurfacePanelProps) {
  const feature = view.choice?.feature
  return (
    <>
      <div className="relative -ml-2">
        <Picker
          label="Feature"
          columns={1}
          value={feature?.name ?? NONE}
          options={OPTIONS}
          onChange={(name) => {
            const chosen = SURFACE_FEATURES.find((candidate) => candidate.name === name)
            onChange({ choice: chosen ? { feature: chosen } : null })
          }}
        />
      </div>
      <div aria-live="polite">
        {feature ? (
          <FeatureDetails feature={feature} />
        ) : (
          <p className="mt-1 text-sm text-primary">Choose a marker on the Moon, or a name from the list.</p>
        )}
      </div>
      <div role="group" aria-label="Markers" className="mt-3 -ml-3 flex flex-wrap">
        {KINDS.map(({ kind, text }) => {
          const on = view.kinds.includes(kind)
          return (
            <TextButton
              key={kind}
              pressed={on}
              onClick={() => onChange({ kinds: on ? view.kinds.filter((other) => other !== kind) : [...view.kinds, kind] })}
            >
              <span className="flex items-center gap-2">
                <FeatureMark kind={kind} className="size-2.5" />
                {text}
              </span>
            </TextButton>
          )
        })}
      </div>
      <div className="mt-2">
        <Switch checked={view.labels} onChange={(labels) => onChange({ labels })}>
          Names
        </Switch>
        <Switch checked={!view.evenLight} onChange={(sunlight) => onChange({ evenLight: !sunlight })}>
          Sunlight of this date
        </Switch>
      </div>
      <p className="mt-2 text-xs text-secondary">
        A selection of features. Names and positions of landforms follow the International Astronomical Union.
      </p>
    </>
  )
}

function FeatureDetails({ feature }: { feature: SurfaceFeature }) {
  const landing = feature.kind === 'landing'
  return (
    <section aria-label={feature.name}>
      <p className="mb-2 text-sm text-primary">{feature.description}</p>
      <Facts>
        <Fact term="Type" text>{KINDS.find(({ kind }) => kind === feature.kind)!.single}</Fact>
        <Fact term="Position">{formatCoordinates(feature)}</Fact>
        <Fact term="Side" text>{Math.abs(feature.longitude) <= 90 ? 'Near side' : 'Far side'}</Fact>
        {landing ? (
          <>
            <Fact term="Landed">
              <time dateTime={feature.landed}>
                {new Date(feature.landed).toLocaleDateString('en-GB', { dateStyle: 'medium', timeZone: 'UTC' })}
              </time>
            </Fact>
            <Fact term="Country" text>{feature.country}</Fact>
          </>
        ) : (
          <>
            <Fact term="Extent">{feature.diameterKm.toLocaleString('en-GB')} km</Fact>
            <Fact term="Name" text>{feature.namedAfter}</Fact>
          </>
        )}
      </Facts>
    </section>
  )
}
