/** Notes by row (or round) number. Rows without a note are left out. */
export type RowNotes = Record<number, string>

/** Returns a changed copy. A blank note is removed. */
export function setRowNote(rowNotes: RowNotes, row: number, note: string): RowNotes {
  const newRowNotes = { ...rowNotes }

  if (note.trim() === '') {
    delete newRowNotes[row]
  } else {
    newRowNotes[row] = note
  }

  return newRowNotes
}
