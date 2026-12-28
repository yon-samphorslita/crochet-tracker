import { type FormEvent, useState } from 'react'
import { MAX_ROW_NOTE_LENGTH } from '../lib/limits'
import { Button } from './Button'

interface RowNoteEditorProps {
  // Such as "Round 3".
  rowLabel: string
  note: string
  onSave: (note: string) => void
  onCancel: () => void
}

/** Edits the note of one row or round while tracking. */
export function RowNoteEditor({ rowLabel, note, onSave, onCancel }: RowNoteEditorProps) {
  const [text, setText] = useState(note)

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    onSave(text.trim())
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-3">
      <label className="flex flex-col gap-2 font-semibold">
        Note for {rowLabel}
        <textarea
          value={text}
          maxLength={MAX_ROW_NOTE_LENGTH}
          rows={3}
          // The user just tapped the note button, so they want to type right away.
          autoFocus
          onChange={(event) => setText(event.target.value)}
          className="rounded-xl border border-muted bg-white p-3 text-base font-normal"
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit">Save note</Button>
      </div>
    </form>
  )
}
