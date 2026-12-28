import { useState } from 'react'
import { MAX_PASTED_NOTES_LENGTH, MAX_ROW_NOTE_LENGTH } from '../lib/limits'
import { type PastedNotes, readPastedNotes } from '../lib/pastedNotes'
import type { RowNotes } from '../lib/rowNotes'
import { Button } from './Button'

interface PasteNotesProps {
  // "Row" or "Round".
  rowName: string
  totalRows: number
  onAdd: (rowNotes: RowNotes) => void
}

/** Fills in many notes at once from a written pattern. */
export function PasteNotes({ rowName, totalRows, onAdd }: PasteNotesProps) {
  const [isOpen, setIsOpen] = useState(false)
  const [text, setText] = useState('')
  const [message, setMessage] = useState('')
  const lowerRowName = rowName.toLowerCase()

  function open() {
    setMessage('')
    setIsOpen(true)
  }

  function close() {
    setText('')
    setMessage('')
    setIsOpen(false)
  }

  function addNotes() {
    const pastedNotes = readPastedNotes(text, totalRows)
    const addedCount = Object.keys(pastedNotes.rowNotes).length
    const problems = getProblems(pastedNotes, lowerRowName, totalRows)

    if (addedCount === 0) {
      // Stay open, so the text can be corrected.
      const nothingFound = `No notes were added. Start each line with its number, such as “${rowName} 1:”.`
      setMessage(problems || nothingFound)
      return
    }

    onAdd(pastedNotes.rowNotes)
    close()
    setMessage(`Notes added for ${getCountText(addedCount, lowerRowName)}. ${problems}`)
  }

  return (
    <div className="flex flex-col gap-3">
      {!isOpen && (
        <Button variant="secondary" onClick={open}>
          Paste notes
        </Button>
      )}
      {isOpen && (
        <>
          <label className="flex flex-col gap-2 font-semibold">
            Paste notes for all {lowerRowName}s
            <textarea
              value={text}
              maxLength={MAX_PASTED_NOTES_LENGTH}
              rows={6}
              autoFocus
              placeholder={`${rowName} 1: ch 6, join\n${rowName} 2: 12 sc in ring`}
              onChange={(event) => setText(event.target.value)}
              className="rounded-xl border border-muted bg-white p-3 text-base font-normal placeholder:text-muted"
            />
          </label>
          <p className="text-sm text-muted">
            Start each {lowerRowName} on a new line with its number. This replaces the notes those {lowerRowName}s
            already have.
          </p>
          <div className="flex gap-3">
            <Button variant="secondary" onClick={close}>
              Cancel
            </Button>
            <Button className="grow" disabled={text.trim() === ''} onClick={addNotes}>
              Add notes
            </Button>
          </div>
        </>
      )}
      {/* Always on the page, so screen readers notice when the message changes. */}
      <p role="status" className="text-sm empty:hidden">
        {message}
      </p>
    </div>
  )
}

function getCountText(count: number, lowerRowName: string): string {
  if (count === 1) {
    return `1 ${lowerRowName}`
  }
  return `${count} ${lowerRowName}s`
}

/** Says which notes were left out, so none go missing unnoticed. */
function getProblems({ missingRows, tooLongRows }: PastedNotes, lowerRowName: string, totalRows: number): string {
  const problems: string[] = []

  if (missingRows.length > 0) {
    const chartSize = getCountText(totalRows, lowerRowName)
    problems.push(`Left out ${getCountText(missingRows.length, lowerRowName)}, because this chart has ${chartSize}.`)
  }
  if (tooLongRows.length > 0) {
    problems.push(`Left out ${lowerRowName} ${tooLongRows.join(', ')}: over ${MAX_ROW_NOTE_LENGTH} characters.`)
  }

  return problems.join(' ')
}
