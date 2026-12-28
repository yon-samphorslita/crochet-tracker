import { type FormEvent, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { saveGridSetup } from '../db/projects'
import { useGrayImage } from '../hooks/useGrayImage'
import { usePhotoSearch } from '../hooks/usePhotoSearch'
import { isFirstSquareFilled, readFilledSquares } from '../lib/chartReader'
import { DEFAULT_CHAIN_GAP } from '../lib/filetPattern'
import { type Corner, DEFAULT_GRID, DEFAULT_ROWS, getCornerPoint, moveCorner } from '../lib/grid'
import { findGrid, type FoundGrid, GRID_PHOTO_SIDE_PX } from '../lib/gridFinder'
import { MAX_SQUARES } from '../lib/limits'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { ChoiceCards } from './ChoiceCards'
import { CopiesField } from './CopiesField'
import { DragHandle } from './DragHandle'
import { ErrorNotice } from './ErrorNotice'
import { FoundationNote } from './FoundationNote'
import { GridOverlay } from './GridOverlay'
import { NotesField } from './NotesField'
import { RowNotesField } from './RowNotesField'
import { Stepper } from './Stepper'

const MIN_SQUARES = 1
const DEFAULT_SETUP: FoundGrid = { grid: DEFAULT_GRID, rows: DEFAULT_ROWS }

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

const CHAIN_GAP_CHOICES: { value: '1' | '2'; label: string; hint: string }[] = [
  { value: '2', label: 'Ch 2, skip 2', hint: '3 stitches a square' },
  { value: '1', label: 'Ch 1, skip 1', hint: '2 stitches a square' },
]

interface GridSetupFormProps {
  project: Project
  photo: Blob
  onSaved: () => void
}

export function GridSetupForm({ project, photo, onSaved }: GridSetupFormProps) {
  const chartAreaRef = useRef<HTMLDivElement>(null)
  const foundGrid = usePhotoSearch(photo, GRID_PHOTO_SIDE_PX, findGrid)
  // Null until the user changes something.
  const [editedGrid, setEditedGrid] = useState<FoundGrid | null>(null)
  const [startSide, setStartSide] = useState(project.startSide)
  const [chainGap, setChainGap] = useState(project.chainGap ?? DEFAULT_CHAIN_GAP)
  const [copies, setCopies] = useState(project.copies)
  const [notes, setNotes] = useState(project.notes)
  const [rowNotes, setRowNotes] = useState(project.rowNotes ?? {})
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const savedGrid = project.grid ? { grid: project.grid, rows: project.total } : null
  const currentGrid = editedGrid ?? savedGrid ?? foundGrid ?? DEFAULT_SETUP
  const { grid, rows } = currentGrid

  const grayImage = useGrayImage(photo)
  const firstRowSquares = grayImage && readFilledSquares(grayImage, grid, rows)?.[0]
  const workToward = startSide === 'left' ? 'right' : 'left'

  function changeGrid(changes: Partial<FoundGrid>) {
    setEditedGrid({ ...currentGrid, ...changes })
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setIsSaving(true)
    setErrorMessage('')

    try {
      await saveGridSetup(project.id, { grid, total: rows, startSide, chainGap, copies, notes: notes.trim(), rowNotes })
      onSaved()
    } catch (error) {
      console.error('Could not save the grid', error)
      setErrorMessage('The grid couldn’t be saved. Try again.')
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <p role="status" className="text-muted">
        {getSearchMessage(foundGrid)}
      </p>

      <ChartView photo={photo} alt={`Chart for ${project.name}`} areaRef={chartAreaRef}>
        <GridOverlay grid={grid} rows={rows} />
        {CORNERS.map(({ corner, label }) => (
          <DragHandle
            key={corner}
            label={label}
            position={getCornerPoint(grid, corner)}
            areaRef={chartAreaRef}
            onMove={(point) => changeGrid({ grid: moveCorner(grid, corner, point) })}
          />
        ))}
      </ChartView>

      <div className="grid grid-cols-2 gap-3">
        <Stepper
          label="Squares across"
          value={grid.cols}
          min={MIN_SQUARES}
          max={MAX_SQUARES}
          onChange={(cols) => changeGrid({ grid: { ...grid, cols } })}
        />
        <Stepper label="Rows" value={rows} min={MIN_SQUARES} max={MAX_SQUARES} onChange={(newRows) => changeGrid({ rows: newRows })} />
      </div>

      {/* For grids that were set by hand before, or to undo changes. */}
      {foundGrid && currentGrid !== foundGrid && (
        <Button variant="secondary" onClick={() => setEditedGrid(foundGrid)}>
          Use the grid from the photo
        </Button>
      )}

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
        {/* Radio values are text, so the number is converted both ways. */}
        <ChoiceCards
          legend="Empty squares"
          name="chainGap"
          choices={CHAIN_GAP_CHOICES}
          selectedValue={chainGap === 1 ? '1' : '2'}
          onChange={(value) => setChainGap(value === '1' ? 1 : 2)}
        />
        <p className="font-semibold">Foundation chain</p>
        <FoundationNote
          squares={grid.cols}
          chainGap={chainGap}
          isFirstSquareFilled={firstRowSquares ? isFirstSquareFilled(firstRowSquares, workToward) : null}
        />
      </div>

      <CopiesField
        copies={copies}
        hint="Copies are worked one after another in the same piece, turning after every row."
        onChange={setCopies}
      />

      <RowNotesField rowName="Row" totalRows={rows} rowNotes={rowNotes} onChange={setRowNotes} />

      <NotesField notes={notes} onChange={setNotes} />

      <ErrorNotice message={errorMessage} />

      <Button type="submit" disabled={isSaving}>
        {isSaving ? 'Saving…' : 'Save grid'}
      </Button>
    </form>
  )
}

function getSearchMessage(foundGrid: FoundGrid | null | undefined): string {
  if (foundGrid === undefined) {
    return 'Finding the grid…'
  }

  if (foundGrid === null) {
    return 'No grid was found in this photo. Drag the circles to the corners of your chart, then enter the squares and rows.'
  }

  return `Found ${foundGrid.grid.cols} squares across and ${foundGrid.rows} rows. Check that the lines match your chart. You can drag the circles to fix them.`
}
