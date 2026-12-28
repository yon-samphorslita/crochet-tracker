import { useState } from 'react'
import { MAX_ROW_NOTE_LENGTH } from '../lib/limits'
import { type RowNotes, setRowNote } from '../lib/rowNotes'
import { PasteNotes } from './PasteNotes'
import { Stepper } from './Stepper'

interface RowNotesFieldProps {
  // "Row" or "Round".
  rowName: string
  totalRows: number
  rowNotes: RowNotes
  onChange: (rowNotes: RowNotes) => void
}

/** Writes notes ahead of time. One row is shown at a time, because charts can have hundreds. */
export function RowNotesField({ rowName, totalRows, rowNotes, onChange }: RowNotesFieldProps) {
  const [chosenRow, setChosenRow] = useState(1)
  // The number of rows can be lowered after a row was chosen here.
  const row = Math.min(chosenRow, totalRows)
  const rowLabel = `${rowName} ${row}`

  function addPastedNotes(pastedNotes: RowNotes) {
    onChange({ ...rowNotes, ...pastedNotes })
    // Show the first new note, so it is easy to check.
    setChosenRow(Math.min(...Object.keys(pastedNotes).map(Number)))
  }

  return (
    <div className="flex flex-col gap-3">
      <Stepper label={`${rowName} notes`} value={row} min={1} max={totalRows} onChange={setChosenRow} />
      <textarea
        aria-label={`Note for ${rowLabel}`}
        placeholder={`Note for ${rowLabel}`}
        value={rowNotes[row] ?? ''}
        maxLength={MAX_ROW_NOTE_LENGTH}
        rows={3}
        onChange={(event) => onChange(setRowNote(rowNotes, row, event.target.value))}
        className="rounded-xl border border-muted bg-white p-3 text-base placeholder:text-muted"
      />
      <p className="text-sm text-muted">
        Optional, such as “5 dc in each arch, ch 3”. Shown when you reach that {rowName.toLowerCase()}.
      </p>
      <PasteNotes rowName={rowName} totalRows={totalRows} onAdd={addPastedNotes} />
    </div>
  )
}
