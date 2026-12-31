import { INTERVALS, SPEEDS, travel, type Interval, type Journey, type Speed } from '../playback'
import { IconButton, ICONS } from './controls'
import { Picker } from './Picker'

const INTERVAL_OPTIONS = INTERVALS.map((value) => ({ value, text: value[0]!.toUpperCase() + value.slice(1) }))
const SPEED_OPTIONS = SPEEDS.map((value) => ({ value, text: `${value} per second`, shortText: `${value}×` }))

interface PlaybackBarProps {
  journey: Journey
  playing: boolean
  interval: Interval
  speed: Speed
  /** Across the dock of a phone, with play in the middle under the thumb. */
  dock?: boolean
  onStep: (journey: Journey) => void
  onPlayingChange: (playing: boolean) => void
  onIntervalChange: (interval: Interval) => void
  onSpeedChange: (speed: Speed) => void
}

export function PlaybackBar(props: PlaybackBarProps) {
  const { journey, playing, interval, speed, dock, onStep, onPlayingChange, onIntervalChange, onSpeedChange } = props
  const previous = travel(journey, interval, -1)
  const next = travel(journey, interval, 1)
  const back = (
    <IconButton
      label={`Back one ${interval}`}
      icon={ICONS.stepBack}
      disabled={!previous}
      onClick={() => previous && onStep(previous)}
    />
  )
  const play = (
    <IconButton
      label={playing ? 'Pause (Space)' : 'Play (Space)'}
      icon={playing ? ICONS.pause : ICONS.play}
      filled={dock}
      disabled={!next && !playing}
      onClick={() => onPlayingChange(!playing)}
    />
  )
  const forward = (
    <IconButton
      label={`Forward one ${interval}`}
      icon={ICONS.stepForward}
      disabled={!next}
      onClick={() => next && onStep(next)}
    />
  )
  const step = (
    <Picker label="Step" columns={dock ? 4 : 1} up value={interval} options={INTERVAL_OPTIONS} onChange={onIntervalChange} />
  )
  const pace = <Picker label="Speed" columns={dock ? 2 : 1} up value={speed} options={SPEED_OPTIONS} onChange={onSpeedChange} />

  if (dock) {
    return (
      <div role="group" aria-label="Time travel" className="relative grid grid-cols-[1fr_auto_1fr] items-center">
        <div className="justify-self-start">{step}</div>
        <div className="flex gap-2">
          {back}
          {play}
          {forward}
        </div>
        <div className="justify-self-end">{pace}</div>
      </div>
    )
  }
  return (
    <div role="group" aria-label="Time travel" className="relative flex items-center">
      {back}
      {play}
      {forward}
      {step}
      {pace}
    </div>
  )
}
