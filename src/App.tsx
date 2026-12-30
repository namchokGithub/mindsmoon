import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import {
  atSameClock,
  localInstant,
  toCalendarDate,
  withMonth,
  type CalendarDate,
} from './astronomy/calendar-date'
import { getDayPhase, getMoonOrientation, getMoonState } from './astronomy/moon'
import { BirthdaySheet } from './components/BirthdaySheet'
import { CalendarPanel } from './components/CalendarPanel'
import { CompareSheet } from './components/CompareSheet'
import { Icon, IconButton, ICONS, TextButton } from './components/controls'
import { EventsSheet } from './components/EventsSheet'
import { LunarInfo } from './components/LunarInfo'
import { MoonFaceDefs } from './components/MoonIcon'
import { MoonStage, type Perspective } from './components/MoonStage'
import { PlaceSheet } from './components/PlaceSheet'
import { PlaybackBar } from './components/PlaybackBar'
import { ShareSheet } from './components/ShareSheet'
import { Starfield } from './components/Starfield'
import { YearTimeline } from './components/YearTimeline'
import { toBuddhistYear } from './format'
import { guessPlace } from './places'
import { momentOf, startAt, travel, type Journey } from './playback'
import { usePreferences } from './preferences'
import { parseShareLink } from './share-link'
import { useLocalDay } from './use-local-day'

type SheetName = 'events' | 'place' | 'birthday' | 'compare' | 'share'

const TOOLS: readonly { sheet: SheetName; text: string; icon: string }[] = [
  { sheet: 'events', text: 'Events', icon: ICONS.events },
  { sheet: 'birthday', text: 'Birthday', icon: ICONS.birthday },
  { sheet: 'compare', text: 'Compare', icon: ICONS.compare },
  { sheet: 'share', text: 'Share', icon: ICONS.share },
]

export function App() {
  const { today, timeZone } = useLocalDay()
  const [linked] = useState(() => parseShareLink(window.location.search))
  const [badLink, setBadLink] = useState(linked === 'invalid')
  /** Leads to the one moment everything on the page shows. Picking a date means its noon. */
  const [journey, setJourney] = useState(() => startAt(linked instanceof Date ? linked : localInstant(today, 12)))
  const [playing, setPlaying] = useState(false)
  const [sheet, setSheet] = useState<SheetName | null>(null)
  const [perspective, setPerspective] = useState<Perspective>('earth')
  const [birthday, setBirthday] = useState<CalendarDate>({ year: 2000, month: 1, day: 1 })
  const [preferences, updatePreferences] = usePreferences()
  const { view, thai, interval, speed } = preferences

  const moment = momentOf(journey)
  const { year, month, day } = toCalendarDate(moment)
  const selected = useMemo<CalendarDate>(() => ({ year, month, day }), [year, month, day])
  const time = moment.getTime()
  const state = useMemo(() => getMoonState(new Date(time)), [time, timeZone])
  const phase = { ...getDayPhase(selected), illumination: state.illumination, waxing: state.waxing }

  const place = useMemo(() => preferences.place ?? guessPlace(timeZone), [preferences.place, timeZone])
  // Without a place there is no sky to show, whatever was picked.
  const shownPerspective = place ? perspective : 'earth'
  const viewpoint = shownPerspective === 'sky' ? place?.coordinates : undefined
  const orientation = useMemo(() => getMoonOrientation(new Date(time), viewpoint), [time, viewpoint])

  // Stable, so that playback does not redraw every day of the calendar at each step.
  const go = useCallback((next: Journey) => {
    setBadLink(false)
    setJourney(next)
    // The address would otherwise bring the linked date back on reload.
    if (window.location.search) window.history.replaceState(null, '', window.location.pathname)
  }, [])
  const show = useCallback(
    (next: Date) => {
      setPlaying(false)
      go(startAt(next))
    },
    [go],
  )
  const select = useCallback((date: CalendarDate) => show(localInstant(date, 12)), [show])

  useEffect(() => {
    if (!playing) return
    const timer = setTimeout(() => {
      const next = travel(journey, interval, 1)
      if (next) go(next)
      else setPlaying(false)
    }, 1000 / speed)
    return () => clearTimeout(timer)
  }, [playing, journey, interval, speed, go])

  const close = () => setSheet(null)

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Starfield />
        <MoonFaceDefs />
        <main
          data-view={view}
          className="app-grid relative min-h-dvh gap-x-8 px-4 pb-4 lg:pb-2 max-lg:gap-y-6 sm:px-6 lg:px-8"
        >
          <MoonStage
            phase={phase}
            orientation={orientation}
            perspective={shownPerspective}
            glideSeconds={playing ? 1 / speed : 0}
            onPerspectiveChange={(next) => {
              setPerspective(next)
              if (next === 'sky' && !place) setSheet('place')
            }}
          />
          <header className="pointer-events-none relative flex h-14 items-center justify-between [grid-area:header]">
            <h1 className="text-lg font-semibold tracking-tight">MindsMoon</h1>
            <nav aria-label="Tools" className="pointer-events-auto -mr-2 flex">
              {TOOLS.map(({ sheet: name, text, icon }) => (
                <button
                  key={name}
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={text}
                  onClick={() => {
                    setPlaying(false)
                    setSheet(name)
                  }}
                  className="flex h-10 min-w-10 items-center justify-center gap-2 rounded-full px-3 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight"
                >
                  <Icon path={icon} />
                  <span className="max-sm:hidden">{text}</span>
                </button>
              ))}
            </nav>
          </header>
          {badLink && (
            <div
              role="alert"
              className="fixed inset-x-4 top-16 z-20 mx-auto flex w-fit max-w-lg items-center gap-2 rounded-xl border border-border bg-surface py-1 pr-1 pl-4 text-sm"
            >
              That link has no date between 1998 and 2100, so this is today’s Moon.
              <IconButton label="Dismiss" icon={ICONS.close} onClick={() => setBadLink(false)} />
            </div>
          )}
          <LunarInfo
            moment={moment}
            phase={phase}
            state={state}
            timeZone={timeZone}
            thai={thai}
            playing={playing}
            place={place}
            onSelect={select}
            onMoment={show}
            onChoosePlace={() => setSheet('place')}
          />
          <CalendarPanel
            view={view}
            selected={selected}
            today={today}
            thai={thai}
            playing={playing}
            onSelect={select}
            onViewChange={(next) => updatePreferences({ view: next })}
            onThaiChange={(next) => updatePreferences({ thai: next })}
          />
          <div className="sticky bottom-0 z-10 flex items-center gap-x-3 bg-background py-2 [grid-area:timeline] max-md:flex-wrap max-lg:-mx-4 max-lg:px-4 lg:rounded-2xl lg:static lg:py-0 lg:bg-background/85">
            <PlaybackBar
              journey={journey}
              playing={playing}
              interval={interval}
              speed={speed}
              onStep={(next) => {
                setPlaying(false)
                go(next)
              }}
              onPlayingChange={setPlaying}
              onIntervalChange={(next) => updatePreferences({ interval: next })}
              onSpeedChange={(next) => updatePreferences({ speed: next })}
            />
            <TextButton onClick={() => select(today)}>Today</TextButton>
            <div className="flex min-w-0 flex-1">
              <YearTimeline
                year={year}
                labelOffset={thai ? toBuddhistYear(selected) - year : 0}
                onChange={(next) => show(atSameClock(withMonth(selected, next, month), moment))}
              />
            </div>
          </div>
        </main>
        {sheet === 'events' && <EventsSheet moment={moment} thai={thai} onMoment={show} onClose={close} />}
        {sheet === 'place' && (
          <PlaceSheet
            place={place}
            guessed={preferences.place === null}
            timeZone={timeZone}
            onChange={(next) => updatePreferences({ place: next })}
            onClose={close}
          />
        )}
        {sheet === 'birthday' && (
          // Noon moves with the timezone, so start afresh when it changes.
          <BirthdaySheet
            key={timeZone}
            birthday={birthday}
            today={today}
            thai={thai}
            onChange={setBirthday}
            onSelect={select}
            onClose={close}
          />
        )}
        {sheet === 'compare' && <CompareSheet key={timeZone} selected={selected} today={today} thai={thai} onClose={close} />}
        {sheet === 'share' && <ShareSheet moment={moment} onClose={close} />}
      </MotionConfig>
    </LazyMotion>
  )
}
