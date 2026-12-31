import { useId, useState, type ReactNode } from 'react'
import { Icon, ICONS } from './controls'
import { ExternalLinkIcon, GitHubIcon, LinkedInIcon, PROJECT_LINKS } from './ProjectLinks'

interface AttributionItem {
  readonly name: string
  readonly purpose: string
  readonly url: string
  readonly license: string
}

const SCIENTIFIC_ATTRIBUTIONS: readonly AttributionItem[] = [
  {
    name: 'Astronomy Engine (Don Cross)',
    purpose: 'Lunar phases, positions, distances, eclipses, apsides, rise/set, and orbital calculations.',
    url: 'https://github.com/cosinekitty/astronomy',
    license: 'MIT License',
  },
  {
    name: 'NASA Scientific Visualization Studio — CGI Moon Kit',
    purpose: 'Lunar surface colour imagery and elevation data converted into surface normal maps.',
    url: 'https://svs.gsfc.nasa.gov/4720',
    license: 'Public domain (NASA media usage guidelines)',
  },
  {
    name: 'NASA Lunar Reconnaissance Orbiter (LRO)',
    purpose: 'LROC camera imagery and LOLA laser altimetry underlying the 3D lunar surface.',
    url: 'https://lunar.gsfc.nasa.gov/',
    license: 'Public domain (NASA)',
  },
  {
    name: 'NASA Earth Observatory — Blue Marble',
    purpose: 'Earth surface and cloud imagery rendered in Orbit mode.',
    url: 'https://science.nasa.gov/earth/earth-observatory/blue-marble-next-generation/',
    license: 'Public domain (NASA)',
  },
  {
    name: 'IAU / USGS Gazetteer of Planetary Nomenclature',
    purpose: 'Official lunar landform names, coordinates, and diameters in the Surface explorer.',
    url: 'https://planetarynames.wr.usgs.gov/',
    license: 'Public domain (USGS / IAU)',
  },
  {
    name: 'NASA NSSDCA — Lunar Landing Sites',
    purpose: 'Apollo landing site coordinates (after Wagner et al., Icarus 283, 2017) alongside other mission sites.',
    url: 'https://nssdc.gsfc.nasa.gov/planetary/lunar/lunar_sites.html',
    license: 'Public domain (NASA)',
  },
  {
    name: 'd3-celestial (Olaf Frohn)',
    purpose: 'Star positions and lines of the constellation figures in Zodiac mode.',
    url: 'https://github.com/ofrohn/d3-celestial',
    license: 'BSD 3-Clause License',
  },
  {
    name: 'python-holidays (Thai lunar year table)',
    purpose: 'Published Thai lunar calendar year types (1914–2029), checked against recorded and announced dates.',
    url: 'https://github.com/vacanza/holidays',
    license: 'MIT License',
  },
  {
    name: 'Dmitrii Kolesnikov (Pixabay)',
    purpose: 'Optional ambient space audio track.',
    url: 'https://pixabay.com/users/the_mountain-3616498/',
    license: 'Pixabay Content License',
  },
]

const THIRD_PARTY_LICENSES: readonly AttributionItem[] = [
  {
    name: 'React & React DOM',
    purpose: 'User interface framework.',
    url: 'https://react.dev',
    license: 'MIT License',
  },
  {
    name: 'Three.js',
    purpose: 'WebGL 3D lunar and orbital rendering engine.',
    url: 'https://threejs.org',
    license: 'MIT License',
  },
  {
    name: 'React Three Fiber & Drei',
    purpose: 'React renderer and camera utilities for Three.js.',
    url: 'https://github.com/pmndrs/react-three-fiber',
    license: 'MIT License',
  },
  {
    name: 'Motion',
    purpose: 'Interface transitions with reduced-motion support.',
    url: 'https://motion.dev',
    license: 'MIT License',
  },
  {
    name: 'Lottie for Web',
    purpose: 'Plays the mascot on the welcome page.',
    url: 'https://github.com/airbnb/lottie-web',
    license: 'MIT License',
  },
  {
    name: 'Tailwind CSS',
    purpose: 'Design tokens and responsive styling.',
    url: 'https://tailwindcss.com',
    license: 'MIT License',
  },
  {
    name: 'Space Grotesk, Inter & Noto Sans Thai (Fontsource)',
    purpose: 'Display, body, and Thai typography.',
    url: 'https://fontsource.org',
    license: 'SIL Open Font License 1.1',
  },
]

const DETAIL_LINKS: readonly { label: string; href: string; ariaLabel: string }[] = [
  { label: 'Repository', href: PROJECT_LINKS.github, ariaLabel: 'MindsMoon GitHub repository' },
  { label: 'Releases', href: PROJECT_LINKS.releases, ariaLabel: 'MindsMoon releases on GitHub' },
  { label: 'Changelog', href: PROJECT_LINKS.changelog, ariaLabel: 'MindsMoon commit changelog on GitHub' },
  { label: 'License', href: PROJECT_LINKS.license, ariaLabel: 'MindsMoon MIT License on GitHub' },
]

/** Folded, everything is under one heading, so that it stays out of the way of the reading. */
export function ProjectCredits({ folded }: { folded: boolean }) {
  if (!folded) return <Credits className="mt-8 border-t border-border pt-6" />
  return (
    <div className="mt-6 border-y border-border">
      <CollapsibleSection large title="Project Credits">
        <Credits className="pt-2 pb-5" />
      </CollapsibleSection>
    </div>
  )
}

function Credits({ className }: { className: string }) {
  return (
    <section aria-label="Project credits" className={`space-y-5 ${className}`}>
      {/* About the Project */}
      <div>
        <h3 className="type-overline">About the project</h3>
        <p className="type-heading mt-2 text-highlight">MindsMoon</p>
        <p className="mt-0.5 text-sm text-primary">Explore the Moon Across Time.</p>
        <p className="mt-1.5 text-xs leading-relaxed text-secondary">
          An interactive lunar exploration platform for discovering the Moon across time.
        </p>
      </div>

      {/* Creator & Developer */}
      <div className="border-t border-border/60 pt-4">
        <h3 className="type-overline">Creator &amp; Developer</h3>
        <div className="mt-2 flex items-baseline justify-between gap-2">
          <span className="text-sm font-medium text-highlight">Namchok Singhachai</span>
          <span className="text-xs text-secondary">Creator &amp; Developer</span>
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <a
            href={PROJECT_LINKS.github}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="MindsMoon on GitHub"
            className="tooltip inline-flex h-8 items-center pocket:h-11 gap-1.5 rounded-full border border-border/70 bg-elevated/40 px-3 text-xs font-medium text-primary transition-colors hover:border-border hover:bg-elevated hover:text-highlight"
          >
            <GitHubIcon className="size-3.5 shrink-0" />
            <span>GitHub</span>
            <ExternalLinkIcon className="size-3 shrink-0 text-secondary" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <a
            href={PROJECT_LINKS.linkedin}
            target="_blank"
            rel="noopener noreferrer"
            aria-label="Namchok Singhachai on LinkedIn"
            className="tooltip inline-flex h-8 items-center pocket:h-11 gap-1.5 rounded-full border border-border/70 bg-elevated/40 px-3 text-xs font-medium text-primary transition-colors hover:border-border hover:bg-elevated hover:text-highlight"
          >
            <LinkedInIcon className="size-3.5 shrink-0" />
            <span>LinkedIn</span>
            <ExternalLinkIcon className="size-3 shrink-0 text-secondary" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
        </div>
      </div>

      {/* Version & License */}
      <div className="border-t border-border/60 pt-4">
        <h3 className="type-overline">Version &amp; License</h3>
        <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-xs">
          <div>
            <dt className="type-label">Version</dt>
            <dd className="mt-0.5 text-sm font-medium tabular-nums text-highlight">v{__APP_VERSION__}</dd>
          </div>
          <div>
            <dt className="type-label">Source License</dt>
            <dd className="mt-0.5 text-sm font-medium text-highlight">{__APP_LICENSE__}</dd>
          </div>
        </dl>
        <p className="mt-2 text-xs leading-relaxed text-secondary">
          The {__APP_LICENSE__} covers MindsMoon’s source code. Scientific data, imagery, audio, fonts, and libraries
          remain under their respective licenses below.
        </p>
        <nav aria-label="Project links" className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1">
          {DETAIL_LINKS.map(({ label, href, ariaLabel }) => (
            <a
              key={label}
              href={href}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={ariaLabel}
              className="inline-flex min-h-8 items-center pocket:min-h-11 gap-1 text-xs font-medium text-primary underline decoration-border underline-offset-4 transition-colors hover:text-highlight hover:decoration-highlight"
            >
              <span>{label}</span>
              <ExternalLinkIcon className="size-3 shrink-0 text-secondary" />
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          ))}
        </nav>
      </div>

      {/* Collapsible Scientific Data & Attribution and Third-party Licenses */}
      <div className="divide-y divide-border/60 border-y border-border/60">
        <CollapsibleSection title="Scientific Data & Attribution" count={SCIENTIFIC_ATTRIBUTIONS.length}>
          <AttributionList items={SCIENTIFIC_ATTRIBUTIONS} />
        </CollapsibleSection>
        <CollapsibleSection title="Third-party Licenses" count={THIRD_PARTY_LICENSES.length}>
          <AttributionList items={THIRD_PARTY_LICENSES} />
        </CollapsibleSection>
      </div>

      {/* Scientific Disclaimer */}
      <div>
        <h3 className="type-overline">Scientific disclaimer</h3>
        <p className="mt-1.5 text-xs leading-relaxed text-secondary">
          All astronomical positions, phases, distances, and events in MindsMoon are calculated mathematically rather
          than directly observed. MindsMoon is intended for educational and exploratory purposes and is not officially
          affiliated with or endorsed by NASA, USGS, the IAU, or any other scientific organization.
        </p>
      </div>

      {/* Minimal Closing Statement */}
      <p className="border-t border-border/50 pt-4 text-center text-xs text-secondary">
        Built with curiosity for the universe.
      </p>
    </section>
  )
}

interface CollapsibleSectionProps {
  title: string
  /** How many entries are inside. */
  count?: number
  large?: boolean
  children: ReactNode
}

function CollapsibleSection({ title, count, large, children }: CollapsibleSectionProps) {
  const id = useId()
  const [open, setOpen] = useState(false)
  return (
    <div>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={() => setOpen((was) => !was)}
          className={`group flex w-full items-center justify-between gap-2 text-left ${large ? 'min-h-12 type-heading' : 'min-h-11 text-xs font-medium'} text-primary transition-colors hover:text-highlight focus-visible:-outline-offset-2`}
        >
          <span className="flex items-center gap-2">
            <span>{title}</span>
            {count !== undefined && <span className="text-2xs tabular-nums text-secondary">{count}</span>}
          </span>
          <span className="shrink-0 text-secondary transition-transform duration-200 group-hover:text-highlight group-aria-expanded:rotate-90 motion-reduce:transition-none">
            <Icon path={ICONS.next} />
          </span>
        </button>
      </h3>
      <div
        id={id}
        className={`grid transition-[grid-template-rows,visibility] duration-200 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'
        }`}
      >
        <div className="min-h-0 overflow-hidden">{children}</div>
      </div>
    </div>
  )
}

function AttributionList({ items }: { items: readonly AttributionItem[] }) {
  return (
    <ul className="space-y-3 pb-4">
      {items.map((item) => (
        <li key={item.name} className="text-xs">
          <a
            href={item.url}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 font-medium pocket:min-h-11 text-highlight underline decoration-border underline-offset-4 transition-colors hover:decoration-highlight"
          >
            <span>{item.name}</span>
            <ExternalLinkIcon className="size-3 shrink-0 text-secondary" />
            <span className="sr-only"> (opens in a new tab)</span>
          </a>
          <p className="mt-1 leading-relaxed text-primary">{item.purpose}</p>
          <p className="mt-0.5 text-2xs text-secondary">{item.license}</p>
        </li>
      ))}
    </ul>
  )
}
