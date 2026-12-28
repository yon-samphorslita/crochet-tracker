import { getRoundPath, type Ring } from '../lib/ring'

interface RingMarkerProps {
  ring: Ring
  round: number
  heightRatio: number
}

/** Highlights the current round and fades the finished rounds inside it. */
export function RingMarker({ ring, round, heightRatio }: RingMarkerProps) {
  const innerPath = getRoundPath(ring, round - 1)
  const outerPath = getRoundPath(ring, round)

  // The viewBox is 1 wide, so ring values can be used without pixel math.
  return (
    <svg
      viewBox={`0 0 1 ${heightRatio}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full"
    >
      <path d={innerPath} className="fill-white/75" />
      {/* With "evenodd", the inner path cuts a hole, so only the band is colored. */}
      <path
        d={outerPath + innerPath}
        fillRule="evenodd"
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
        className="fill-marker/20 stroke-marker"
      />
    </svg>
  )
}
