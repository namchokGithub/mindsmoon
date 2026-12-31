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

/** What the orbit scene can leave out. */
export type OrbitLayer = 'path' | 'plane' | 'grid' | 'shadow' | 'sunlight' | 'distance'

export const ORBIT_LAYERS: readonly { value: OrbitLayer; text: string }[] = [
  { value: 'path', text: 'Orbital path' },
  { value: 'plane', text: 'Reference plane' },
  { value: 'grid', text: 'Orbital grid' },
  { value: 'shadow', text: 'Earth’s shadow' },
  { value: 'sunlight', text: 'Sunlight' },
  { value: 'distance', text: 'Distances' },
]

export const INITIAL_ORBIT_LAYERS: readonly OrbitLayer[] = ['path', 'plane', 'grid', 'shadow', 'sunlight']

/** Null follows the sign that the Moon is in. */
export type ChosenSign = SignName | null
