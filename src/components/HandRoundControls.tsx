import { MAX_ROUNDS } from '../lib/limits'
import {
  getEvenRadii,
  getOuterRadius,
  getRoundLimits,
  MAX_RADIUS,
  MIN_OUTER_RADIUS,
  scaleRadii,
  setRoundRadius,
} from '../lib/ring'
import { ChoiceCards } from './ChoiceCards'
import { SizeSlider } from './SizeSlider'
import { Stepper } from './Stepper'

export type ResizeMode = 'all' | 'one'

const RESIZE_CHOICES: { value: ResizeMode; label: string; hint: string }[] = [
  { value: 'all', label: 'All rounds', hint: 'Do this first' },
  { value: 'one', label: 'One round', hint: 'For uneven rounds' },
]

interface HandRoundControlsProps {
  radii: number[]
  resizeMode: ResizeMode
  chosenRound: number
  onRadiiChange: (radii: number[]) => void
  onResizeModeChange: (resizeMode: ResizeMode) => void
  onChosenRoundChange: (round: number) => void
}

/** Sets the number and size of the rounds as circles, for charts the app can't read. */
export function HandRoundControls({
  radii,
  resizeMode,
  chosenRound,
  onRadiiChange,
  onResizeModeChange,
  onChosenRoundChange,
}: HandRoundControlsProps) {
  const roundCount = radii.length

  function handleRoundCountChange(newRoundCount: number) {
    onRadiiChange(getEvenRadii(newRoundCount, getOuterRadius(radii)))
    // The chosen round may not exist any more.
    onChosenRoundChange(Math.min(chosenRound, newRoundCount))
  }

  return (
    <>
      {/* The slider comes first, so the chart stays in view while resizing. */}
      {resizeMode === 'all' && (
        <SizeSlider
          label="Size of all rounds"
          value={getOuterRadius(radii)}
          min={MIN_OUTER_RADIUS}
          max={MAX_RADIUS}
          onChange={(radius) => onRadiiChange(scaleRadii(radii, radius))}
        />
      )}

      {resizeMode === 'one' && (
        <>
          <SizeSlider
            label={`Size of round ${chosenRound}`}
            value={radii[chosenRound - 1]}
            {...getRoundLimits(radii, chosenRound)}
            onChange={(radius) => onRadiiChange(setRoundRadius(radii, chosenRound, radius))}
          />
          <Stepper
            label="Round to change"
            value={chosenRound}
            min={1}
            max={roundCount}
            onChange={onChosenRoundChange}
          />
        </>
      )}

      <ChoiceCards
        legend="Change the size of"
        name="resizeMode"
        choices={RESIZE_CHOICES}
        selectedValue={resizeMode}
        onChange={onResizeModeChange}
      />

      <div>
        <Stepper label="Rounds" value={roundCount} min={1} max={MAX_ROUNDS} onChange={handleRoundCountChange} />
        <p className="mt-2 text-sm text-muted">Changing this spaces all rounds evenly again.</p>
      </div>
    </>
  )
}
