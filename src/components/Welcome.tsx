import * as m from 'motion/react-m'
import { useEffect, useRef } from 'react'
import { MAX_DATE, MIN_DATE } from '../astronomy/calendar-date'
import { Switch } from './controls'
import { Mascot } from './Mascot'
import { FooterSocialLinks } from './ProjectLinks'

interface WelcomeProps {
  /** The current year, marked between the first and the last one. */
  year: number
  /** Opens with the explorer from the next visit on. */
  skipped: boolean
  onSkippedChange: (skipped: boolean) => void
  /** Receives the place of the Moon. The real one is in MoonStage, under this page. */
  onHorizon: (element: HTMLElement | null) => void
  /** The Moon is there to stand on, so the mascot can come. */
  landed: boolean
  onBegin: () => void
}

/** The opening page. index.html shows its name and text before any script has loaded, in the same places. */
export function Welcome({ year, skipped, onSkippedChange, onHorizon, landed, onBegin }: WelcomeProps) {
  const begin = useRef<HTMLButtonElement>(null)
  useEffect(() => {
    // Opened from the header, whose button is now hidden. On a first visit nothing has focus to lose.
    if (document.activeElement !== document.body) begin.current!.focus()
    window.scrollTo(0, 0)
    const { style } = document.documentElement
    style.overflow = 'hidden'
    return () => {
      style.overflow = ''
    }
  }, [])
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onBegin()
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [onBegin])

  return (
    <m.section
      aria-label="Welcome"
      exit={{ opacity: 0, pointerEvents: 'none' }}
      transition={{ duration: 0.6, ease: 'easeOut' }}
      className="welcome-page"
    >
      <div ref={onHorizon} className="welcome-horizon">
        <m.div
          initial={false}
          animate={landed ? { opacity: 1, y: '0%' } : { opacity: 0, y: '-12%' }}
          exit={{ y: '-12%', scale: 0.9, transition: { duration: 0.6, ease: 'easeIn' } }}
          transition={{ duration: 0.7, ease: 'easeOut' }}
          className="absolute bottom-full left-1/2 -ml-[calc(var(--mascot)/2)] w-(--mascot)"
        >
          {/* Its feet are a little above the bottom of the picture. */}
          <Mascot className="translate-y-[10%]" />
        </m.div>
      </div>
      <p className="welcome-brand">MindsMoon</p>
      <div className="welcome-text">
        <h1 className="welcome-headline">Explore the Moon Across Time.</h1>
        <p className="welcome-description">
          Every night tells a different story. Discover the Moon as it was, as it is, and as it will be.
        </p>
      </div>
      <div className="welcome-actions">
        <Years year={year} />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 max-wide:flex-col">
          <button
            ref={begin}
            type="button"
            onClick={onBegin}
            className="h-12 rounded-full bg-highlight px-7 text-base font-semibold text-background transition-colors hover:bg-primary"
          >
            Begin Exploration
          </button>
          <Switch checked={skipped} onChange={onSkippedChange}>
            Skip this next time
          </Switch>
        </div>
      </div>
      <footer className="welcome-credits">
        <p>Created by Namchok Singhachai</p>
        <FooterSocialLinks />
      </footer>
    </m.section>
  )
}

/** The years to explore, to scale, with the current one between them. */
function Years({ year }: { year: number }) {
  const share = (year - MIN_DATE.year) / (MAX_DATE.year - MIN_DATE.year)
  return (
    <div
      role="img"
      aria-label={`Every day from ${MIN_DATE.year} to ${MAX_DATE.year}`}
      className="flex w-full max-w-80 items-center gap-3 type-stat text-xl text-highlight"
    >
      {MIN_DATE.year}
      <span className="relative h-px flex-1 bg-secondary">
        <span style={{ left: `${share * 100}%` }} className="absolute size-1.5 -translate-1/2 rounded-full bg-highlight">
          <span className="absolute bottom-full left-1/2 -translate-x-1/2 pb-0.5 text-2xs text-primary">{year}</span>
        </span>
      </span>
      {MAX_DATE.year}
    </div>
  )
}
