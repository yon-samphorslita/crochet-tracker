import { type ChangeEvent, useId, useState } from 'react'
import { Button } from './Button'

interface StepperProps {
  label: string
  value: number
  min: number
  max: number
  onChange: (value: number) => void
}

/** A number with minus and plus buttons. The number can also be typed for big charts. */
export function Stepper({ label, value, min, max, onChange }: StepperProps) {
  const inputId = useId()
  // Holds unfinished typing, such as an empty box. Null means "show the real value".
  const [typedText, setTypedText] = useState<string | null>(null)

  function handleTyping(event: ChangeEvent<HTMLInputElement>) {
    const text = event.target.value
    setTypedText(text)

    const typedNumber = Number(text)
    if (Number.isInteger(typedNumber) && typedNumber >= min && typedNumber <= max) {
      onChange(typedNumber)
    }
  }

  function changeBy(amount: number) {
    setTypedText(null)
    onChange(value + amount)
  }

  return (
    <div>
      <label htmlFor={inputId} className="mb-2 block font-semibold">
        {label}
      </label>
      <div className="flex gap-2">
        <Button
          variant="secondary"
          aria-label={`${label}: one less`}
          disabled={value <= min}
          onClick={() => changeBy(-1)}
          className="w-11 shrink-0"
        >
          −
        </Button>
        <input
          id={inputId}
          type="text"
          inputMode="numeric"
          autoComplete="off"
          value={typedText ?? value}
          onChange={handleTyping}
          // Leaving the box drops anything invalid and shows the real value again.
          onBlur={() => setTypedText(null)}
          className="min-h-11 w-full min-w-0 rounded-xl border border-muted bg-white text-center text-base"
        />
        <Button
          variant="secondary"
          aria-label={`${label}: one more`}
          disabled={value >= max}
          onClick={() => changeBy(1)}
          className="w-11 shrink-0"
        >
          +
        </Button>
      </div>
    </div>
  )
}
