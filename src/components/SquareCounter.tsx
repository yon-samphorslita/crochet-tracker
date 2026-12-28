import { Button } from './Button'

interface SquareCounterProps {
  count: number
  max: number
  // Sends the change, not the new count, so quick taps are never lost.
  onChange: (change: number) => void
}

/** Counts the squares done in the current row. */
export function SquareCounter({ count, max, onChange }: SquareCounterProps) {
  return (
    <div className="flex items-center gap-2">
      <Button
        variant="secondary"
        aria-label="One square less"
        disabled={count <= 0}
        onClick={() => onChange(-1)}
        className="w-14"
      >
        −
      </Button>
      <p role="status" className="grow text-center tabular-nums">
        <span className="font-semibold">{count}</span> of {max} squares
      </p>
      <Button
        variant="secondary"
        aria-label="One square more"
        disabled={count >= max}
        onClick={() => onChange(1)}
        className="w-14"
      >
        +
      </Button>
    </div>
  )
}
