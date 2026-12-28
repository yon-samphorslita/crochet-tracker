import { type ReactNode, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { completeRow, saveRowNote, undoRow } from '../db/projects'
import { useElementHeight } from '../hooks/useElementHeight'
import { useSaveTap } from '../hooks/useSaveTap'
import { useWakeLock } from '../hooks/useWakeLock'
import { getRowName, type WorkingProgress } from '../lib/progress'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'
import { RowNoteEditor } from './RowNoteEditor'

interface ProgressPanelProps {
  project: Project
  progress: WorkingProgress
  // Shown beside the row number, such as the direction.
  sideNote?: ReactNode
  // Extra controls above the buttons, such as the square counter.
  children?: ReactNode
  onHeightChange?: (height: number) => void
}

/** The controls that stay at the bottom of the screen while tracking rows or rounds. */
export function ProgressPanel({ project, progress, sideNote, children, onHeightChange }: ProgressPanelProps) {
  const panelRef = useRef<HTMLElement>(null)
  const [isEditingNote, setIsEditingNote] = useState(false)
  const { errorMessage, saveTap } = useSaveTap()
  useWakeLock()
  useElementHeight(panelRef, onHeightChange)

  const rowName = getRowName(project.mode)
  const rowNote = project.rowNotes?.[progress.row] ?? ''

  function handleNoteSave(note: string) {
    // Closed only after saving, so the text is not lost when saving fails.
    saveTap(async () => {
      await saveRowNote(project.id, progress.row, note)
      setIsEditingNote(false)
    })
  }

  return (
    <section
      ref={panelRef}
      aria-label="Progress"
      className="sticky bottom-0 -mx-4 mt-4 -mb-6 flex flex-col gap-3 border-t border-line bg-ground px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <ErrorNotice message={errorMessage} />

      {/* The other controls are hidden while typing, so the row can't change under the note. */}
      {isEditingNote && (
        <RowNoteEditor
          rowLabel={`${rowName} ${progress.row}`}
          note={rowNote}
          onSave={handleNoteSave}
          onCancel={() => setIsEditingNote(false)}
        />
      )}

      {!isEditingNote && (
        <>
          <div className="flex flex-wrap items-center justify-between gap-x-3">
            <div role="status">
              <p className="font-display text-2xl font-bold">
                {rowName} {progress.row} of {project.total}
              </p>
              {project.copies !== 1 && (
                <p className="text-muted">{getCopyText(progress.copy, project.copies)}</p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setIsEditingNote(true)}
              className="min-h-11 rounded-md px-1 font-semibold text-berry underline"
            >
              {rowNote ? 'Edit note' : 'Add note'}
            </button>
            {sideNote}
          </div>

          {/* pre-line keeps the line breaks the user typed. */}
          {rowNote && (
            <p className="max-h-24 overflow-y-auto rounded-xl bg-soft px-3 py-2 whitespace-pre-line wrap-break-word">
              {rowNote}
            </p>
          )}

          {children}

          <div className="flex gap-3">
            <Button
              variant="secondary"
              disabled={project.step === 0}
              onClick={() => saveTap(() => undoRow(project.id))}
            >
              Undo
            </Button>
            {/* 76 px tall, so it is easy to hit without looking up from the work. */}
            <Button className="h-19 grow text-xl" onClick={() => saveTap(() => completeRow(project.id))}>
              Next {rowName.toLowerCase()}
            </Button>
          </div>

          {project.notes && (
            <details className="rounded-xl border border-line bg-white px-4">
              <summary className="min-h-11 cursor-pointer py-2.5 font-semibold">Extra instructions</summary>
              <p className="mb-3 max-h-32 overflow-y-auto whitespace-pre-line wrap-break-word">{project.notes}</p>
            </details>
          )}
        </>
      )}
    </section>
  )
}

function getCopyText(copy: number, copies: number | null): string {
  if (copies === null) {
    return `Copy ${copy}`
  }

  return `Copy ${copy} of ${copies}`
}
