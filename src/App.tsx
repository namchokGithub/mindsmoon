import {
  AnimatePresence,
  domAnimation,
  LazyMotion,
  MotionConfig,
} from "motion/react";
import {
  lazy,
  Suspense,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ComponentType,
  type ReactNode,
} from "react";
import {
  atSameClock,
  localInstant,
  toCalendarDate,
  type CalendarDate,
} from "./astronomy/calendar-date";
import {
  getDayPhase,
  getMoonOrientation,
  getMoonState,
} from "./astronomy/moon";
import { BirthdaySheet } from "./components/BirthdaySheet";
import { CalendarPanel } from "./components/CalendarPanel";
import { CompareSheet } from "./components/CompareSheet";
import { Dock } from "./components/Dock";
import {
  IconButton,
  ICONS,
  Tabs,
  TextButton,
} from "./components/controls";
import {
  BirthdayIcon,
  CompareIcon,
  EventsIcon,
  LearnIcon,
  ShareIcon,
  SoundIcon,
  type IconProps,
} from "./components/icons";
import { CycleSheet } from "./components/CycleSheet";
import { EventsSheet } from "./components/EventsSheet";
import { LearnSheet } from "./components/LearnSheet";
import { LunarInfo } from "./components/LunarInfo";
import { MoonFaceDefs } from "./components/MoonIcon";
import { MoreMenu } from "./components/MoreMenu";
import { MoonStage, type Perspective } from "./components/MoonStage";
import { PlaceSheet } from "./components/PlaceSheet";
import { PlaybackBar } from "./components/PlaybackBar";
import { FooterSocialLinks } from "./components/ProjectLinks";
import { ShareSheet } from "./components/ShareSheet";
import { Starfield } from "./components/Starfield";
import { Welcome } from "./components/Welcome";
import { YearTimeline } from "./components/YearTimeline";
import { ErrorBoundary } from "./error-boundary";
import { formatDate, toBuddhistYear } from "./format";
import {
  INITIAL_ORBIT_LAYERS,
  INITIAL_SURFACE,
  MODES,
  type ChosenSign,
  type Mode,
  type OrbitLayer,
  type SurfaceView,
} from "./modes";
import { guessPlace } from "./places";
import { momentOf, startAt, travel, type Journey } from "./playback";
import { usePreferences } from "./preferences";
import { parseShareLink } from "./share-link";
import { useLocalDay } from "./use-local-day";
import { useMusic } from "./use-music";
import { usePocket } from "./use-pocket";

const OrbitStage = lazy(() => import("./components/OrbitStage"));
const OrbitPanel = lazy(() => import("./components/OrbitPanel"));
const ZodiacStage = lazy(() => import("./components/ZodiacStage"));
const ZodiacPanel = lazy(() => import("./components/ZodiacPanel"));
const SurfacePanel = lazy(() => import("./components/SurfacePanel"));
const EclipseStage = lazy(() => import("./components/EclipseStage"));
const EclipsePanel = lazy(() => import("./components/EclipsePanel"));

const LOAD_FAILED =
  "This view could not load. Check the connection and reload the page.";

type SheetName =
  | "cycle"
  | "learn"
  | "events"
  | "place"
  | "birthday"
  | "compare"
  | "share";

const TOOLS: readonly { sheet: SheetName; text: string; Icon: ComponentType<IconProps> }[] = [
  { sheet: "events", text: "Events", Icon: EventsIcon },
  { sheet: "birthday", text: "Birthday", Icon: BirthdayIcon },
  { sheet: "compare", text: "Compare", Icon: CompareIcon },
  { sheet: "share", text: "Share", Icon: ShareIcon },
  { sheet: "learn", text: "Learn", Icon: LearnIcon },
];
/** The tools that a phone keeps in its header. The others are in a menu there. */
const ESSENTIAL: readonly SheetName[] = ["events", "share"];
const MORE_TOOLS = TOOLS.filter(({ sheet }) => !ESSENTIAL.includes(sheet));

const TOOL_CLASS =
  "flex h-10 min-w-8 items-center justify-center gap-1.5 rounded-full px-1.5 text-sm font-medium text-primary transition-colors hover:bg-elevated hover:text-highlight min-[22.5rem]:min-w-9 sm:min-w-10 md:has-[span]:px-2.75 pocket:size-11 pocket:px-0 pocket:has-[span]:px-0";

export function App() {
  const { today, timeZone } = useLocalDay();
  const [linked] = useState(() => parseShareLink(window.location.search));
  const [badLink, setBadLink] = useState(linked === "invalid");
  /** Leads to the one moment everything on the page shows. Picking a date means its noon. */
  const [journey, setJourney] = useState(() =>
    startAt(linked instanceof Date ? linked : localInstant(today, 12)),
  );
  const [playing, setPlaying] = useState(false);
  const [sheet, setSheet] = useState<SheetName | null>(null);
  const [mode, setMode] = useState<Mode>("moon");
  const pocket = usePocket();
  const [dockOpen, setDockOpen] = useState(false);
  const [surface, setSurface] = useState<SurfaceView>(INITIAL_SURFACE);
  const [orbitLayers, setOrbitLayers] =
    useState<readonly OrbitLayer[]>(INITIAL_ORBIT_LAYERS);
  const [sign, setSign] = useState<ChosenSign>(null);
  const [perspective, setPerspective] = useState<Perspective>("earth");
  const [birthday, setBirthday] = useState<CalendarDate>({
    year: 2000,
    month: 1,
    day: 1,
  });
  const [shareBirthdayMoment, setShareBirthdayMoment] = useState<Date | null>(
    null,
  );
  const [compareFirstDate, setCompareFirstDate] = useState<CalendarDate | null>(
    null,
  );
  const [preferences, updatePreferences] = usePreferences();
  const { view, thai, astrology, simpleMoon, interval, speed } = preferences;

  /** Covers the explorer, which is already there and shares its Moon. A link to a date goes straight to it. */
  const [welcome, setWelcome] = useState(
    linked === null && preferences.welcome,
  );
  const [horizon, setHorizon] = useState<HTMLElement | null>(null);
  const [landed, setLanded] = useState(false);
  const page = useRef<HTMLElement>(null);
  const begin = useCallback(() => {
    setWelcome(false);
    // The button goes away, and would take the keyboard focus with it.
    page.current?.focus({ preventScroll: true });
  }, []);

  const music = useMusic(preferences.music, (next) =>
    updatePreferences({ music: next }),
  );

  const moment = momentOf(journey);
  const { year, month, day } = toCalendarDate(moment);
  const selected = useMemo<CalendarDate>(
    () => ({ year, month, day }),
    [year, month, day],
  );
  const time = moment.getTime();
  const state = useMemo(() => getMoonState(new Date(time)), [time, timeZone]);
  const phase = {
    ...getDayPhase(selected),
    illumination: state.illumination,
    waxing: state.waxing,
  };

  const place = useMemo(
    () => preferences.place ?? guessPlace(timeZone),
    [preferences.place, timeZone],
  );
  // Without a place there is no sky to show, whatever was picked.
  const shownPerspective = place && mode === "moon" ? perspective : "earth";
  const viewpoint = shownPerspective === "sky" ? place?.coordinates : undefined;
  const orientation = useMemo(
    () => getMoonOrientation(new Date(time), viewpoint),
    [time, viewpoint],
  );

  // Stable, so that playback does not redraw every day of the calendar at each step.
  const go = useCallback((next: Journey) => {
    setBadLink(false);
    setJourney(next);
    // The address would otherwise bring the linked date back on reload.
    if (window.location.search)
      window.history.replaceState(null, "", window.location.pathname);
  }, []);
  const show = useCallback(
    (next: Date) => {
      setPlaying(false);
      go(startAt(next));
    },
    [go],
  );
  const select = useCallback(
    (date: CalendarDate) => show(localInstant(date, 12)),
    [show],
  );

  /** When the next step of playback belongs, so that the time a step takes to draw does not add up. */
  const due = useRef(0);
  useEffect(() => {
    if (!playing) {
      due.current = 0;
      return;
    }
    const now = performance.now();
    const latest = now + 1000 / speed;
    const at = due.current ? Math.min(Math.max(due.current, now), latest) : latest;
    const timer = setTimeout(() => {
      due.current = at + 1000 / speed;
      const next = travel(journey, interval, 1);
      if (next) go(next);
      else setPlaying(false);
    }, at - now);
    return () => clearTimeout(timer);
  }, [playing, journey, interval, speed, go]);

  // Space plays and pauses, except in a sheet or the welcome, which cover the controls.
  useEffect(() => {
    if (sheet || welcome) return;
    // Browsers count a clicked button as :focus-visible once a key goes down, so this keeps its own record.
    let clicked = true;
    const onPointerDown = () => {
      clicked = true;
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== " ") clicked = false;
      if (
        event.key !== " " ||
        event.defaultPrevented ||
        event.metaKey ||
        event.ctrlKey ||
        event.altKey
      )
        return;
      const button = (event.target as Element).closest<HTMLElement>(
        'button, [role="button"]',
      );
      if (button) {
        // Space presses a button reached with the keyboard. One that was only clicked gives it up,
        // apart from another play button.
        if (button.dataset.keepsSpace !== undefined) return;
        if (!clicked || button.ariaExpanded === "true") return;
        button.blur();
      }
      event.preventDefault();
      if (!event.repeat) setPlaying((latest) => !latest);
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [sheet, welcome]);

  const close = () => {
    setSheet(null);
    setShareBirthdayMoment(null);
    setCompareFirstDate(null);
  };
  const openTool = (name: SheetName) => {
    setPlaying(false);
    setSheet(name);
  };
  const glideSeconds = playing ? 1 / speed : 0;
  const setAstrology = (next: boolean) =>
    updatePreferences({ astrology: next });

  // Only the stage in use is mounted, so there is never more than one 3D scene.
  const stages: Record<Mode, () => ReactNode> = {
    moon: renderMoon,
    surface: renderMoon,
    orbit: () => (
      <OrbitStage
        moment={moment}
        layers={orbitLayers}
        glideSeconds={glideSeconds}
      />
    ),
    zodiac: () => (
      <ZodiacStage
        moment={moment}
        illumination={state.illumination}
        waxing={state.waxing}
        signs={astrology}
        chosen={sign}
        glideSeconds={glideSeconds}
        onChoose={setSign}
      />
    ),
    eclipse: () => <EclipseStage
        moment={moment}
        glideSeconds={glideSeconds}
        onMoment={show}
      />,
  };
  const panels: Record<Exclude<Mode, "moon">, () => ReactNode> = {
    orbit: () => (
      <OrbitPanel
        moment={moment}
        phase={phase}
        state={state}
        layers={orbitLayers}
        onLayersChange={setOrbitLayers}
      />
    ),
    zodiac: () => (
      <ZodiacPanel
        moment={moment}
        astrology={astrology}
        chosen={sign}
        onChoose={setSign}
        onAstrologyChange={setAstrology}
      />
    ),
    surface: () => (
      <SurfacePanel
        view={surface}
        onChange={(change) =>
          setSurface((latest) => ({ ...latest, ...change }))
        }
      />
    ),
    eclipse: () => (
      <EclipsePanel moment={moment} place={place} onMoment={show} />
    ),
  };
  function renderMoon() {
    return (
      <MoonStage
        phase={phase}
        orientation={orientation}
        perspective={shownPerspective}
        glideSeconds={glideSeconds}
        onPerspectiveChange={(next) => {
          setPerspective(next);
          if (next === "sky" && !place) setSheet("place");
        }}
        surface={mode === "surface" ? surface : null}
        simple={simpleMoon}
        welcome={welcome}
        horizon={horizon}
        onLanded={setLanded}
        onSimpleChange={(next) => updatePreferences({ simpleMoon: next })}
        onFeature={(feature) =>
          setSurface((latest) => ({ ...latest, choice: { feature } }))
        }
      />
    );
  }

  const calendar = (
    <CalendarPanel
      view={view}
      selected={selected}
      today={today}
      thai={thai}
      glideSeconds={glideSeconds}
      onSelect={select}
      onViewChange={(next) => updatePreferences({ view: next })}
      onThaiChange={(next) => updatePreferences({ thai: next })}
    />
  );
  const playback = (
    <PlaybackBar
      journey={journey}
      playing={playing}
      interval={interval}
      speed={speed}
      dock={pocket !== null}
      onStep={(next) => {
        setPlaying(false);
        go(next);
      }}
      onPlayingChange={setPlaying}
      onIntervalChange={(next) => updatePreferences({ interval: next })}
      onSpeedChange={(next) => updatePreferences({ speed: next })}
    />
  );
  const timeline = (
    <YearTimeline
      moment={moment}
      selected={selected}
      yearOffset={thai ? toBuddhistYear(selected) - year : 0}
      glideSeconds={glideSeconds}
      onChange={(next) => show(atSameClock(next, moment))}
    />
  );

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Starfield />
        <MoonFaceDefs />
        <main
          ref={page}
          tabIndex={-1}
          data-view={view}
          data-welcome={welcome ? "" : undefined}
          data-covered={sheet ? "" : undefined}
          className="app-grid outline-none relative overflow-x-clip min-h-dvh gap-x-8 px-4 pb-4 lg:pb-2 max-lg:gap-y-6 sm:px-6 lg:px-8 pocket:gap-x-4 pocket:gap-y-0 pocket:p-(--margins)">
          {/* Keyed, so that a mode that could not load leaves the others usable. */}
          <ErrorBoundary
            key={mode === "surface" ? "moon" : mode}
            fallback={
              <p
                role="status"
                className="grid place-items-center text-sm text-primary [grid-area:stage]">
                {LOAD_FAILED}
              </p>
            }>
            <Suspense fallback={<div className="[grid-area:stage]" />}>
              {stages[mode]()}
            </Suspense>
          </ErrorBoundary>
          <div className="reveal z-1 self-start justify-self-center rounded-full bg-background/85 [--reveal-delay:0.75s] [grid-area:stage]">
            <Tabs
              label="Explore"
              value={mode}
              options={MODES}
              onChange={setMode}
            />
          </div>
          <header className="reveal pointer-events-none relative z-2 flex h-14 items-center justify-between pocket:h-11 [--reveal-delay:0.6s] [grid-area:header]">
            <h1 className="type-title">
              <button
                type="button"
                aria-label="MindsMoon, open the welcome page"
                onClick={() => {
                  setPlaying(false);
                  setMode("moon");
                  setWelcome(true);
                }}
                className="pointer-events-auto rounded-sm pocket:h-11">
                MindsMoon
              </button>
            </h1>
            <nav aria-label="Tools" className="pointer-events-auto -mr-2 flex pocket:-mr-3">
              <button
                ref={music.button}
                type="button"
                role="switch"
                aria-checked={music.playing}
                aria-label="Music"
                onClick={music.toggle}
                className={TOOL_CLASS}>
                <SoundIcon muted={!music.playing} />
                {/* <span className="max-md:hidden">Music</span> */}
              </button>
              {TOOLS.map(({ sheet: name, text, Icon }) => (
                <button
                  key={name}
                  type="button"
                  aria-haspopup="dialog"
                  aria-label={text}
                  onClick={() => openTool(name)}
                  className={`${TOOL_CLASS} ${ESSENTIAL.includes(name) ? "" : "pocket:hidden"}`}>
                  <Icon />
                  <span className="max-md:hidden pocket:hidden">{text}</span>
                </button>
              ))}
              <MoreMenu
                items={MORE_TOOLS}
                onChoose={openTool}
                className={TOOL_CLASS}
              />
            </nav>
          </header>
          {badLink && (
            <div
              role="alert"
              className="fixed inset-x-4 top-16 z-20 mx-auto flex w-fit max-w-lg items-center gap-2 rounded-xl border border-border bg-surface py-1 pr-1 pl-4 text-sm">
              That link has no date between 1998 and 2100, so this is today’s
              Moon.
              <IconButton
                label="Dismiss"
                icon={ICONS.close}
                onClick={() => setBadLink(false)}
              />
            </div>
          )}
          <LunarInfo
            moment={moment}
            phase={phase}
            state={state}
            timeZone={timeZone}
            thai={thai}
            glideSeconds={glideSeconds}
            place={place}
            hidden={pocket !== null && dockOpen}
            onSelect={select}
            onMoment={show}
            onChoosePlace={() => setSheet("place")}
            onCycle={() => setSheet("cycle")}
            detail={
              mode === "moon" ? null : (
                <ErrorBoundary
                  key={mode}
                  fallback={
                    <p className="text-sm text-primary">{LOAD_FAILED}</p>
                  }>
                  <Suspense>{panels[mode]()}</Suspense>
                </ErrorBoundary>
              )
            }
          />
          {pocket ? (
            <Dock
              open={dockOpen}
              onOpenChange={setDockOpen}
              date={formatDate(selected)}
              onToday={() => select(today)}
              calendar={calendar}>
              {playback}
              <div className="flex">{timeline}</div>
            </Dock>
          ) : (
            <>
              {calendar}
              <div className="reveal sticky bottom-0 z-10 [--reveal-delay:1.3s] flex items-center gap-x-3 bg-background py-2 [grid-area:timeline] max-lg:-mx-4 max-lg:px-4 lg:rounded-2xl lg:static lg:mt-4 lg:py-0 lg:bg-background/85">
                {playback}
                <TextButton onClick={() => select(today)}>Today</TextButton>
                <div className="flex min-w-0 flex-1">{timeline}</div>
                <FooterSocialLinks />
              </div>
            </>
          )}
        </main>
        <AnimatePresence>
          {welcome && (
            <Welcome
              year={today.year}
              skipped={!preferences.welcome}
              onSkippedChange={(next) => updatePreferences({ welcome: !next })}
              onHorizon={setHorizon}
              landed={landed}
              onBegin={begin}
            />
          )}
        </AnimatePresence>
        {sheet === "cycle" && (
          <CycleSheet moment={moment} onMoment={show} onClose={close} />
        )}
        {sheet === "learn" && (
          <LearnSheet
            phase={phase}
            astrology={astrology}
            onAstrologyChange={setAstrology}
            onExplore={(next) => {
              setMode(next);
              close();
            }}
            onClose={close}
          />
        )}
        {sheet === "events" && (
          <EventsSheet
            moment={moment}
            thai={thai}
            onMoment={show}
            onClose={close}
          />
        )}
        {sheet === "place" && (
          <PlaceSheet
            place={place}
            guessed={preferences.place === null}
            timeZone={timeZone}
            onChange={(next) => updatePreferences({ place: next })}
            onClose={close}
          />
        )}
        {sheet === "birthday" && (
          // Noon moves with the timezone, so start afresh when it changes.
          <BirthdaySheet
            key={timeZone}
            birthday={birthday}
            today={today}
            thai={thai}
            onChange={setBirthday}
            onSelect={select}
            onShare={(birthdayMoment) => {
              setShareBirthdayMoment(birthdayMoment);
              setSheet("share");
            }}
            onCompare={(birthdayDate) => {
              setCompareFirstDate(birthdayDate);
              setSheet("compare");
            }}
            onClose={close}
          />
        )}
        {sheet === "compare" && (
          <CompareSheet
            key={`${timeZone}-${compareFirstDate ? "birthday" : "default"}`}
            selected={compareFirstDate ?? selected}
            today={today}
            thai={thai}
            minYear={compareFirstDate ? 1900 : undefined}
            onClose={close}
          />
        )}
        {sheet === "share" && (
          <ShareSheet
            moment={shareBirthdayMoment ?? moment}
            birthday={shareBirthdayMoment !== null}
            onClose={close}
          />
        )}
      </MotionConfig>
    </LazyMotion>
  );
}
