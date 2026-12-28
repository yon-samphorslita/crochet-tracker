import { getInnerRadius, type Ring } from '../lib/ring'

interface RingMarkerProps {
  ring: Ring
  round: number
  heightRatio: number
}

/** Highlights the current round and fades the finished rounds inside it. */
export function RingMarker({ ring, round, heightRatio }: RingMarkerProps) {
  const innerRadius = getInnerRadius(ring.radii, round)
  const outerRadius = ring.radii[round - 1]
  const center = { cx: ring.cx, cy: ring.cy }

  // The viewBox is 1 wide, so ring values can be used without pixel math.
  return (
    <svg
      viewBox={`0 0 1 ${heightRatio}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full fill-none"
    >
      <circle {...center} r={innerRadius} className="fill-white/75" />
      {/* A thick circle outline fills the band between the inner and outer edge. */}
      <circle
        {...center}
        r={(innerRadius + outerRadius) / 2}
        strokeWidth={outerRadius - innerRadius}
        className="stroke-marker/20"
      />
      <circle
        {...center}
        r={innerRadius}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        className="stroke-marker"
      />
      <circle
        {...center}
        r={outerRadius}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        className="stroke-marker"
      />
    </svg>
  )
}
