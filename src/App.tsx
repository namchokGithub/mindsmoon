import { domAnimation, LazyMotion, MotionConfig } from 'motion/react'
import { useMemo, useState } from 'react'
import { withMonth, type CalendarDate } from './astronomy/calendar-date'
import { getDayPhase, getMoonDetails } from './astronomy/moon'
import type { CalendarView } from './components/Calendar'
import { CalendarPanel } from './components/CalendarPanel'
import { TextButton } from './components/controls'
import { LunarInfo } from './components/LunarInfo'
import { MoonFaceDefs } from './components/MoonIcon'
import { MoonStage } from './components/MoonStage'
import { Starfield } from './components/Starfield'
import { YearTimeline } from './components/YearTimeline'
import { useToday } from './use-today'

export function App() {
  const today = useToday()
  const [selected, setSelected] = useState<CalendarDate>(today)
  const [view, setView] = useState<CalendarView>('month')
  const phase = getDayPhase(selected)
  const details = useMemo(() => getMoonDetails(selected), [selected])

  return (
    <LazyMotion features={domAnimation} strict>
      <MotionConfig reducedMotion="user">
        <Starfield />
        <MoonFaceDefs />
        <main
          data-view={view}
          className="app-grid relative min-h-dvh gap-x-8 px-4 pb-4 lg:pb-2 max-lg:gap-y-6 sm:px-6 lg:px-8"
        >
          <MoonStage phase={phase} />
          <h1 className="pointer-events-none relative flex h-14 items-center text-lg font-semibold tracking-tight [grid-area:header]">
            MindsMoon
          </h1>
          <LunarInfo phase={phase} details={details} onSelect={setSelected} />
          <CalendarPanel
            view={view}
            selected={selected}
            today={today}
            onSelect={setSelected}
            onViewChange={setView}
          />
          <div className="sticky bottom-0 z-10 flex items-center gap-3 bg-background py-2 [grid-area:timeline] max-lg:-mx-4 max-lg:px-4 lg:rounded-2xl lg:static lg:py-0 lg:bg-background/85">
            <TextButton onClick={() => setSelected(today)}>Today</TextButton>
            <YearTimeline year={selected.year} onChange={(year) => setSelected(withMonth(selected, year, selected.month))} />
          </div>
        </main>
      </MotionConfig>
    </LazyMotion>
  )
}
