import { type FormEvent, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { saveGridSetup } from '../db/projects'
import { type Corner, DEFAULT_GRID, DEFAULT_ROWS, getCornerPoint, type Grid, moveCorner } from '../lib/grid'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { ChoiceCards } from './ChoiceCards'
import { GridCornerHandle } from './GridCornerHandle'
import { GridOverlay } from './GridOverlay'
import { Stepper } from './Stepper'

const MIN_SQUARES = 1
const MAX_SQUARES = 300
const MAX_COPIES = 99

const CORNERS: { corner: Corner; label: string }[] = [
  { corner: 'topLeft', label: 'Top left corner' },
  { corner: 'topRight', label: 'Top right corner' },
  { corner: 'bottomLeft', label: 'Bottom left corner' },
  { corner: 'bottomRight', label: 'Bottom right corner' },
]

const START_SIDE_CHOICES: { value: Project['startSide']; label: string; hint: string }[] = [
  { value: 'left', label: 'Left', hint: 'Work right →' },
  { value: 'right', label: 'Right', hint: '← Work left' },
]

interface GridSetupFormProps {
  project: Project
  photo: Blob
  onSaved: () => void
}

export function GridSetupForm({ project, photo, onSaved }: GridSetupFormProps) {
  const chartAreaRef = useRef<HTMLDivElement>(null)
  const [grid, setGrid] = useState<Grid>(project.grid ?? DEFAULT_GRID)
  // A total of 0 means this chart has not been set up before.
  const [rows, setRows] = useState(project.total || DEFAULT_ROWS)
  const [startSide, setStartSide] = useState(project.startSide)
  const [isRepeating, setIsRepeating] = useState(project.copies === null)
  const [copyCount, setCopyCount] = useState(project.copies ?? 1)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setErrorMessage('')

    // Null means the chart repeats with no end.
    const copies = isRepeating ? null : copyCount

    try {
      await saveGridSetup(project.id, { grid, total: rows, startSide, copies })
      onSaved()
    } catch (error) {
      console.error('Could not save the grid', error)
      setErrorMessage('The grid couldn’t be saved. Try again.')
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <p className="text-muted">
        Drag the circles to the corners of your chart. Pinch the chart to zoom in for small squares.
      </p>

      <ChartView photo={photo} alt={`Chart for ${project.name}`} areaRef={chartAreaRef}>
        <GridOverlay grid={grid} rows={rows} />
        {CORNERS.map(({ corner, label }) => (
          <GridCornerHandle
            key={corner}
            label={label}
            position={getCornerPoint(grid, corner)}
            areaRef={chartAreaRef}
            onMove={(point) => setGrid((currentGrid) => moveCorner(currentGrid, corner, point))}
          />
        ))}
      </ChartView>

      <div className="grid grid-cols-2 gap-3">
        <Stepper
          label="Squares across"
          value={grid.cols}
          min={MIN_SQUARES}
          max={MAX_SQUARES}
          onChange={(cols) => setGrid((currentGrid) => ({ ...currentGrid, cols }))}
        />
        <Stepper label="Rows" value={rows} min={MIN_SQUARES} max={MAX_SQUARES} onChange={setRows} />
      </div>

      <div>
        <ChoiceCards
          legend="Row 1 starts on the"
          name="startSide"
          choices={START_SIDE_CHOICES}
          selectedValue={startSide}
          onChange={setStartSide}
        />
        <p className="mt-2 text-sm text-muted">Row 1 is the shaded row at the bottom.</p>
      </div>

      <div className="flex flex-col gap-3">
        {!isRepeating && (
          <Stepper label="Copies" value={copyCount} min={1} max={MAX_COPIES} onChange={setCopyCount} />
        )}
        <label className="flex min-h-11 cursor-pointer items-center gap-3 font-semibold">
          <input
            type="checkbox"
            checked={isRepeating}
            onChange={(event) => setIsRepeating(event.target.checked)}
            className="size-5 shrink-0 accent-berry"
          />
          Keep repeating the chart
        </label>
        <p className="text-sm text-muted">
          Copies are worked one after another in the same piece, turning after every row.
        </p>
      </div>

      {errorMessage && (
        <p role="alert" className="font-semibold text-berry-dark">
          {errorMessage}
        </p>
      )}

      <Button type="submit" disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save grid'}
      </Button>
    </form>
  )
}
