import type { Ring } from '../lib/ring'

interface RingOverlayProps {
  ring: Ring
  // The round being resized is drawn thicker.
  selectedRound: number
  heightRatio: number
}

const CENTER_DOT_RADIUS = 0.005

/** Draws every round over the chart while it is being set up. */
export function RingOverlay({ ring, selectedRound, heightRatio }: RingOverlayProps) {
  return (
    <svg
      viewBox={`0 0 1 ${heightRatio}`}
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full fill-none stroke-berry"
    >
      {ring.radii.map((radius, index) => {
        const isSelected = index + 1 === selectedRound

        return (
          <circle
            key={index}
            cx={ring.cx}
            cy={ring.cy}
            r={radius}
            strokeWidth={isSelected ? 3 : 1}
            vectorEffect="non-scaling-stroke"
          />
        )
      })}
      <circle cx={ring.cx} cy={ring.cy} r={CENTER_DOT_RADIUS} className="fill-berry stroke-none" />
    </svg>
  )
}
