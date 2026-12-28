import { saveSquareCount } from '../db/projects'
import { useSaveTap } from '../hooks/useSaveTap'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

interface SquareCounterProps {
  projectId: string
  count: number
  max: number
}

/** Counts the squares done in the current row. */
export function SquareCounter({ projectId, count, max }: SquareCounterProps) {
  const { errorMessage, saveTap } = useSaveTap()

  // Saves the change, not the new count, so quick taps are never lost.
  function changeBy(change: number) {
    saveTap(() => saveSquareCount(projectId, change))
  }

  return (
    <div>
      <ErrorNotice message={errorMessage} />
      <div className="flex items-center gap-2">
        <Button
          variant="secondary"
          aria-label="One square less"
          disabled={count <= 0}
          onClick={() => changeBy(-1)}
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
          onClick={() => changeBy(1)}
          className="w-14"
        >
          +
        </Button>
      </div>
    </div>
  )
}
