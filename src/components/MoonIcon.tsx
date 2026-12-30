import moonFace from '../assets/moon-face.webp'

const FACE_ID = 'moon-face'

/** Shared lunar surface for every textured MoonIcon. Render once per page. */
export function MoonFaceDefs() {
  return (
    <svg className="absolute size-0" aria-hidden="true">
      <pattern id={FACE_ID} patternUnits="userSpaceOnUse" x="-50" y="-50" width="100" height="100">
        <image href={moonFace} width="100" height="100" />
      </pattern>
    </svg>
  )
}

/** Outline of the lit part of a disc of radius 50, lunar north up, as seen from Earth. */
function litPath(illumination: number, waxing: boolean): string {
  const limb = waxing ? 1 : 0
  const terminator = illumination < 0.5 ? 1 - limb : limb
  const width = Math.abs(50 - 100 * illumination).toFixed(2)
  return `M0-50A50 50 0 0 ${limb} 0 50A${width} 50 0 0 ${terminator} 0-50Z`
}

interface MoonShapeProps {
  illumination: number
  waxing: boolean
  textured?: boolean
}

/** The Moon as part of a larger SVG, with radius 50 around the origin. */
export function MoonShape({ illumination, waxing, textured = false }: MoonShapeProps) {
  return (
    <>
      <circle r="50" className="fill-elevated" />
      <path
        d={litPath(illumination, waxing)}
        className={textured ? undefined : 'fill-primary'}
        fill={textured ? `url(#${FACE_ID})` : undefined}
      />
    </>
  )
}

export function MoonIcon({ className, ...moon }: MoonShapeProps & { className?: string }) {
  return (
    <svg viewBox="-51 -51 102 102" className={className} aria-hidden="true">
      <MoonShape {...moon} />
    </svg>
  )
}
