import { Switch } from './controls'
import { Sheet } from './Sheet'

const TOPICS: readonly { title: string; text: string }[] = [
  {
    title: 'Why the Moon has phases',
    text: 'The Sun always lights half of the Moon. As the Moon goes round the Earth, we see that half from a changing angle. The Earth’s shadow plays no part, except during an eclipse. From one new moon to the next takes about 29.5 days.',
  },
  {
    title: 'Why we see one side',
    text: 'The Moon turns once on its axis in the time it takes to go once round the Earth, so the same side faces us. The far side gets just as much sunlight. Small wobbles, called libration, let us see about 59% of the surface over time.',
  },
  {
    title: 'Why its size changes',
    text: 'The orbit is an ellipse, so the distance varies between about 356,000 and 407,000 km. Near perigee, the closest point, a full moon looks up to 14% wider than at apogee.',
  },
  {
    title: 'What makes tides',
    text: 'The Moon pulls harder on the near side of the Earth than on the far side. The difference stretches the oceans. The Sun does the same at a little under half the strength, and the two add up at new and full moon.',
  },
  {
    title: 'When eclipses happen',
    text: 'A lunar eclipse needs a full moon close to the plane of the Earth’s orbit. The Moon’s path is tilted by about 5°, so most full moons pass above or below the shadow.',
  },
]

interface LearnSheetProps {
  astrology: boolean
  onAstrologyChange: (astrology: boolean) => void
  onClose: () => void
}

export function LearnSheet({ astrology, onAstrologyChange, onClose }: LearnSheetProps) {
  return (
    <Sheet title="About the Moon" onClose={onClose}>
      <section aria-labelledby="learn-astronomy">
        <h3 id="learn-astronomy" className="text-sm text-secondary">
          Astronomy
        </h3>
        {TOPICS.map(({ title, text }) => (
          <div key={title} className="mt-3">
            <h4 className="font-medium">{title}</h4>
            <p className="mt-1 text-sm leading-relaxed text-primary">{text}</p>
          </div>
        ))}
      </section>
      <section aria-labelledby="learn-astrology" className="mt-6 border-t border-border pt-4">
        <h3 id="learn-astrology" className="text-sm text-secondary">
          Astrology
        </h3>
        {astrology && (
          <div className="mt-3 rounded-xl bg-elevated px-4 py-3">
            <h4 className="font-medium">Traditional belief, not science</h4>
            <p className="mt-1 text-sm leading-relaxed text-primary">
              For more than two thousand years people have read meaning into the sign that the Moon stands in. Western
              astrology links it with feelings and habits. Controlled studies have found no such effect. The Zodiac view
              shows these traditions as culture, apart from the calculated positions.
            </p>
          </div>
        )}
        <div className="mt-2">
          <Switch checked={astrology} onChange={onAstrologyChange}>
            Show signs and astrology
          </Switch>
        </div>
      </section>
    </Sheet>
  )
}
