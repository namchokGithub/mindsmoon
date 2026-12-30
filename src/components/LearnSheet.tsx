import * as m from 'motion/react-m'
import { lazy, Suspense, useId, useState, type ReactNode } from 'react'
import type { DayPhase } from '../astronomy/moon'
import { ErrorBoundary } from '../error-boundary'
import { formatDate } from '../format'
import { ASTROLOGY_SOURCES, FACT_SOURCES, LESSONS, MOON_FACTS, type DiagramName, type Lesson, type Source } from '../lessons'
import type { Mode } from '../modes'
import { Icon, ICONS, Switch, Tabs } from './controls'
import { MoonIcon } from './MoonIcon'
import { ExternalLinkIcon, GitHubIcon, LinkedInIcon, PROJECT_LINKS } from './ProjectLinks'
import { Sheet } from './Sheet'

const LunarDiagram = lazy(() => import('./LunarDiagrams'))

const SUBJECTS = [
  { value: 'astronomy', text: 'Astronomy' },
  { value: 'astrology', text: 'Astrology' },
] as const
type Subject = (typeof SUBJECTS)[number]['value']

interface LearnSheetProps {
  phase: DayPhase
  astrology: boolean
  onAstrologyChange: (astrology: boolean) => void
  /** Leaves the panel for a mode. */
  onExplore: (mode: Mode) => void
  onClose: () => void
}

export function LearnSheet({ phase, astrology, onAstrologyChange, onExplore, onClose }: LearnSheetProps) {
  const [subject, setSubject] = useState<Subject>('astronomy')
  // Kept here, so that a look at the other subject does not fold everything up.
  const [open, setOpen] = useState<readonly DiagramName[]>(['phases'])
  const toggle = (name: DiagramName) =>
    setOpen((latest) => (latest.includes(name) ? latest.filter((each) => each !== name) : [...latest, name]))

  return (
    <Sheet title="About the Moon" scroll={false} onClose={onClose}>
      <div className="flex shrink-0 border-b border-border px-5 pb-3">
        <Tabs pill label="Subject" value={subject} options={SUBJECTS} onChange={setSubject} />
      </div>
      {/* Keyed, so that each subject starts at its top. */}
      <m.div
        key={subject}
        role="region"
        aria-label={subject === 'astronomy' ? 'Astronomy' : 'Astrology'}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.25 }}
        className="relative min-h-0 flex-1 overflow-x-hidden overflow-y-auto overscroll-contain px-5 pt-4 pb-5 [scrollbar-gutter:stable]"
      >
        {subject === 'astronomy' ? (
          <>
            <Overview phase={phase} onExplore={onExplore} />
            <div className="mt-4 divide-y divide-border border-y border-border">
              {LESSONS.map((lesson) => (
                <Topic
                  key={lesson.diagram}
                  lesson={lesson}
                  open={open.includes(lesson.diagram)}
                  onToggle={() => toggle(lesson.diagram)}
                  onExplore={onExplore}
                />
              ))}
            </div>
          </>
        ) : (
          <Astrology shown={astrology} onShownChange={onAstrologyChange} onExplore={onExplore} />
        )}
        <ProjectCredits />
      </m.div>
    </Sheet>
  )
}

function Overview({ phase, onExplore }: { phase: DayPhase; onExplore: (mode: Mode) => void }) {
  return (
    <div>
      <div className="flex items-center gap-4">
        <MoonIcon illumination={phase.illumination} waxing={phase.waxing} textured className="size-20 shrink-0" />
        <div className="min-w-0">
          <p className="font-medium">{phase.name}</p>
          <p className="text-sm text-secondary">{formatDate(phase.date)}</p>
          <ExploreButton onClick={() => onExplore('moon')}>Turn it in 3D</ExploreButton>
        </div>
      </div>
      <dl className="mt-4 grid grid-cols-2 gap-x-5 gap-y-3 text-sm tabular-nums">
        {MOON_FACTS.map(({ term, value }) => (
          <div key={term}>
            <dt className="text-xs text-secondary">{term}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
      <Sources sources={FACT_SOURCES} />
    </div>
  )
}

interface TopicProps {
  lesson: Lesson
  open: boolean
  onToggle: () => void
  onExplore: (mode: Mode) => void
}

function Topic({ lesson, open, onToggle, onExplore }: TopicProps) {
  const id = useId()
  // The drawing loads when its topic first opens, and then stays for the closing motion.
  const [opened, setOpened] = useState(open)
  if (open && !opened) setOpened(true)
  const { diagram, title, text, note, explore, sources } = lesson
  return (
    <section>
      <h3>
        <button
          type="button"
          aria-expanded={open}
          aria-controls={id}
          onClick={onToggle}
          className="group flex min-h-12 w-full items-center justify-between gap-3 text-left font-medium transition-colors hover:text-highlight focus-visible:-outline-offset-2"
        >
          {title}
          <span className="shrink-0 text-secondary transition-transform duration-300 group-hover:text-highlight group-aria-expanded:rotate-90 motion-reduce:transition-none">
            <Icon path={ICONS.next} />
          </span>
        </button>
      </h3>
      <div
        id={id}
        className={`grid transition-[grid-template-rows,visibility] duration-300 ease-out motion-reduce:transition-none ${open ? 'grid-rows-[1fr]' : 'invisible grid-rows-[0fr]'}`}
      >
        <div className="min-h-0 overflow-hidden">
          <p className="text-sm leading-relaxed text-primary">{text}</p>
          <div className="mt-3 aspect-2/1">
            {opened && (
              <ErrorBoundary fallback={<p className="text-sm text-secondary">The drawing could not load.</p>}>
                <Suspense>
                  <LunarDiagram name={diagram} />
                </Suspense>
              </ErrorBoundary>
            )}
          </div>
          <p className="mt-2 text-xs text-secondary">{note}</p>
          <ExploreButton onClick={() => onExplore(explore.mode)}>{explore.text}</ExploreButton>
          <Sources sources={sources} />
          <div className="h-4" />
        </div>
      </div>
    </section>
  )
}

interface AstrologyProps {
  shown: boolean
  onShownChange: (shown: boolean) => void
  onExplore: (mode: Mode) => void
}

function Astrology({ shown, onShownChange, onExplore }: AstrologyProps) {
  return (
    <>
      <Switch checked={shown} onChange={onShownChange}>
        Show signs and astrology
      </Switch>
      {shown ? (
        <div className="light-up mt-3">
          <h3 className="font-medium">Traditional belief, not science</h3>
          <p className="mt-1 text-sm leading-relaxed text-primary">
            For more than two thousand years people have read meaning into the sign that the Moon stands in. Western
            astrology links it with feelings and habits. Controlled studies have found no such effect. The Zodiac view
            shows these traditions as culture, apart from the calculated positions.
          </p>
          <ExploreButton onClick={() => onExplore('zodiac')}>See the signs in Zodiac</ExploreButton>
          <Sources sources={ASTROLOGY_SOURCES} />
        </div>
      ) : (
        <div className="light-up mt-3">
          <p className="text-sm leading-relaxed text-primary">
            Astrology is hidden everywhere. The Zodiac view still shows the real constellations.
          </p>
          <ExploreButton onClick={() => onExplore('zodiac')}>See the constellations in Zodiac</ExploreButton>
        </div>
      )}
    </>
  )
}

function ExploreButton({ onClick, children }: { onClick: () => void; children: ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="flex min-h-9 items-center gap-1.5 text-left text-sm font-medium text-highlight underline decoration-border underline-offset-4 transition-colors hover:decoration-highlight focus-visible:-outline-offset-2"
    >
      {children}
    </button>
  )
}

function Sources({ sources }: { sources: readonly Source[] }) {
  return (
    <div className="mt-2 text-xs text-secondary">
      <h4>{sources.length > 1 ? 'Sources' : 'Source'}</h4>
      <ul>
        {sources.map(({ text, url }) => (
          <li key={url}>
            <a
              href={url}
              target="_blank"
              rel="noreferrer"
              className="inline-block py-1 text-primary underline decoration-border underline-offset-4 transition-colors hover:text-highlight hover:decoration-highlight focus-visible:-outline-offset-2"
            >
              {text}
              <span className="sr-only"> (opens in a new tab)</span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  )
}

function ProjectCredits() {
  return (
    <section aria-label="Project credits" className="mt-6 border-t border-border/60 pt-4">
      <h3 className="text-xs font-medium tracking-wide text-secondary uppercase">Project credits</h3>
      <p className="mt-2 text-sm font-semibold text-highlight">MindsMoon</p>
      <p className="mt-1 text-xs leading-relaxed text-secondary">
        An interactive 3D lunar calendar for exploring the Moon’s phases, orbit, and eclipses from 1998 to 2100.
      </p>
      <div className="mt-3 flex items-baseline justify-between gap-2 text-xs">
        <span className="text-secondary">Creator &amp; Developer</span>
        <span className="font-medium text-primary">Namchok Singhachai</span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <a
          href={PROJECT_LINKS.github}
          target="_blank"
          rel="noopener noreferrer"
          aria-label="MindsMoon GitHub repository"
          className="tooltip inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-elevated/40 px-3 text-xs font-medium text-primary transition-colors hover:border-border hover:bg-elevated hover:text-highlight"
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
          aria-label="Namchok Singhachai LinkedIn profile"
          className="tooltip inline-flex h-8 items-center gap-1.5 rounded-full border border-border/70 bg-elevated/40 px-3 text-xs font-medium text-primary transition-colors hover:border-border hover:bg-elevated hover:text-highlight"
        >
          <LinkedInIcon className="size-3.5 shrink-0" />
          <span>LinkedIn</span>
          <ExternalLinkIcon className="size-3 shrink-0 text-secondary" />
          <span className="sr-only"> (opens in a new tab)</span>
        </a>
      </div>
    </section>
  )
}
