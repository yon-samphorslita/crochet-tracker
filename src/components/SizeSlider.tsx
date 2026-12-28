import { useId } from 'react'
import { Button } from './Button'

// Fractions of the photo width. On a phone this is less than half a pixel.
const SIZE_STEP = 0.001

interface SizeSliderProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** A slider for quick changes, with buttons for the last small adjustments. */
export function SizeSlider({ label, value, min, max, onChange }: SizeSliderProps) {
  const sliderId = useId()

  return (
    <div>
      <label htmlFor={sliderId} className="mb-2 block font-semibold">
        {label}
      </label>
      <div className="flex items-center gap-3">
        <Button
          variant="secondary"
          aria-label={`${label}: a little smaller`}
          disabled={value <= min}
          onClick={() => onChange(value - SIZE_STEP)}
          className="w-11 shrink-0"
        >
          −
        </Button>
        <input
          id={sliderId}
          type="range"
          min={min}
          max={max}
          step={SIZE_STEP}
          value={value}
          onChange={(event) => onChange(Number(event.target.value))}
          className="h-11 w-full min-w-0 accent-berry"
        />
        <Button
          variant="secondary"
          aria-label={`${label}: a little bigger`}
          disabled={value >= max}
          onClick={() => onChange(value + SIZE_STEP)}
          className="w-11 shrink-0"
        >
          +
        </Button>
      </div>
    </div>
  )
}
