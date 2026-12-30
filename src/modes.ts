import type { SignName } from './astronomy/zodiac'
import type { FeatureKind, SurfaceFeature } from './surface/features'

/** What the stage shows. Every mode shares the selected moment, the calendar and playback. */
export type Mode = 'moon' | 'orbit' | 'zodiac' | 'surface' | 'eclipse'

export const MODES: readonly { value: Mode; text: string }[] = [
  { value: 'moon', text: 'Moon' },
  { value: 'orbit', text: 'Orbit' },
  { value: 'zodiac', text: 'Zodiac' },
  { value: 'surface', text: 'Surface' },
  { value: 'eclipse', text: 'Eclipse' },
]

/** What the surface explorer shows. */
export interface SurfaceView {
  readonly kinds: readonly FeatureKind[]
  readonly labels: boolean
  /** Lights the side in view. Off, the Sun lights the Moon as on the selected date. */
  readonly evenLight: boolean
  /** The latest choice. Each one is a new object, so choosing a feature again flies back to it. */
  readonly choice: { readonly feature: SurfaceFeature } | null
}

export const INITIAL_SURFACE: SurfaceView = {
  kinds: ['mare', 'landing'],
  labels: true,
  evenLight: true,
  choice: null,
}

/** Null follows the sign that the Moon is in. */
export type ChosenSign = SignName | null
