import { type FormEvent, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { saveGridSetup } from '../db/projects'
import { type Corner, DEFAULT_GRID, DEFAULT_ROWS, getCornerPoint, type Grid, moveCorner } from '../lib/grid'
import { MAX_SQUARES } from '../lib/limits'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { ChoiceCards } from './ChoiceCards'
import { CopiesField } from './CopiesField'
import { DragHandle } from './DragHandle'
import { ErrorNotice } from './ErrorNotice'
import { GridOverlay } from './GridOverlay'
import { NotesField } from './NotesField'
import { Stepper } from './Stepper'

const MIN_SQUARES = 1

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
  const [copies, setCopies] = useState(project.copies)
  const [notes, setNotes] = useState(project.notes)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setErrorMessage('')

    try {
      await saveGridSetup(project.id, { grid, total: rows, startSide, copies, notes: notes.trim() })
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
          <DragHandle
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

      <CopiesField
        copies={copies}
        hint="Copies are worked one after another in the same piece, turning after every row."
        onChange={setCopies}
      />

      <NotesField notes={notes} onChange={setNotes} />

      <ErrorNotice message={errorMessage} />

      <Button type="submit" disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save grid'}
      </Button>
    </form>
  )
}
