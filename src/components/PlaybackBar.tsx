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
  onStep: (journey: Journey) => void
  onPlayingChange: (playing: boolean) => void
  onIntervalChange: (interval: Interval) => void
  onSpeedChange: (speed: Speed) => void
}

export function PlaybackBar(props: PlaybackBarProps) {
  const { journey, playing, interval, speed, onStep, onPlayingChange, onIntervalChange, onSpeedChange } = props
  const previous = travel(journey, interval, -1)
  const next = travel(journey, interval, 1)
  return (
    <div role="group" aria-label="Time travel" className="relative flex items-center max-md:basis-full">
      <IconButton
        label={`Back one ${interval}`}
        icon={ICONS.stepBack}
        disabled={!previous}
        onClick={() => previous && onStep(previous)}
      />
      <IconButton
        label={playing ? 'Pause' : 'Play'}
        icon={playing ? ICONS.pause : ICONS.play}
        disabled={!next && !playing}
        onClick={() => onPlayingChange(!playing)}
      />
      <IconButton
        label={`Forward one ${interval}`}
        icon={ICONS.stepForward}
        disabled={!next}
        onClick={() => next && onStep(next)}
      />
      <Picker label="Step" columns={1} up value={interval} options={INTERVAL_OPTIONS} onChange={onIntervalChange} />
      <Picker label="Speed" columns={1} up value={speed} options={SPEED_OPTIONS} onChange={onSpeedChange} />
    </div>
  )
}
