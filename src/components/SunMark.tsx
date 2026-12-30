/** The Sun as a small sign with rays, drawn around the origin of an SVG. */
export function SunMark({ radius }: { radius: number }) {
  const rays = Array.from({ length: 8 }, (_, i) => {
    const angle = (i * Math.PI) / 4
    const [x, y] = [Math.cos(angle) * radius, Math.sin(angle) * radius]
    return `M${x * 1.35} ${y * 1.35}L${x * 1.75} ${y * 1.75}`
  }).join('')
  return (
    <g className="fill-highlight stroke-highlight" strokeWidth={radius / 5} strokeLinecap="round">
      <circle r={radius} stroke="none" />
      <path d={rays} />
    </g>
  )
}
