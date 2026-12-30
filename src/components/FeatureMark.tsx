import type { FeatureKind } from '../surface/features'

/** Shapes keep the kinds apart without colour. All fit a 10 by 10 box. */
const SHAPES: Record<FeatureKind, string> = {
  crater: 'M5 1.500a3.500 3.500 0 1 0 0 7 3.500 3.500 0 0 0 0-7z',
  mare: 'M1 5c1.300-1.500 2.700-1.500 4 0s2.700 1.500 4 0',
  mountain: 'M1 8.500 5 1.500l4 7z',
  landing: 'M5 .5v9M.5 5h9',
}

export function FeatureMark({ kind, className }: { kind: FeatureKind; className: string }) {
  return (
    <svg
      viewBox="0 0 10 10"
      aria-hidden="true"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`overflow-visible fill-none stroke-current ${className}`}
    >
      <path d={SHAPES[kind]} />
    </svg>
  )
}
