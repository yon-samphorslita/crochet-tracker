import { useState } from 'react'
import { MAX_COPIES } from '../lib/limits'
import { Stepper } from './Stepper'

interface CopiesFieldProps {
  // Null means the chart repeats with no end.
  copies: number | null
  hint: string
  onChange: (copies: number | null) => void
}

export function CopiesField({ copies, hint, onChange }: CopiesFieldProps) {
  // Remembers the number, so unticking "keep repeating" brings it back.
  const [lastCount, setLastCount] = useState(copies ?? 1)

  function handleCountChange(count: number) {
    setLastCount(count)
    onChange(count)
  }

  return (
    <div className="flex flex-col gap-3">
      {copies !== null && (
        <Stepper label="Copies" value={copies} min={1} max={MAX_COPIES} onChange={handleCountChange} />
      )}
      <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
        <input
          type="checkbox"
          checked={copies === null}
          onChange={(event) => onChange(event.target.checked ? null : lastCount)}
          className="size-5 shrink-0 accent-berry"
        />
        Keep repeating the chart
      </label>
      <p className="text-sm text-muted">{hint}</p>
    </div>
  )
}
