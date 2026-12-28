import type { ReactNode } from 'react'
import type { Project } from '../db/db'
import { completeRow, undoRow } from '../db/projects'
import { useSaveTap } from '../hooks/useSaveTap'
import { useWakeLock } from '../hooks/useWakeLock'
import { getRowName, type WorkingProgress } from '../lib/progress'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

interface ProgressPanelProps {
  project: Project
  progress: WorkingProgress
  // Shown beside the row number, such as the direction.
  sideNote?: ReactNode
  // Extra controls above the buttons, such as the square counter.
  children?: ReactNode
}

/** The controls that stay at the bottom of the screen while tracking rows or rounds. */
export function ProgressPanel({ project, progress, sideNote, children }: ProgressPanelProps) {
  const { errorMessage, saveTap } = useSaveTap()
  useWakeLock()
  const rowName = getRowName(project.mode)

  return (
    <section
      aria-label="Progress"
      className="sticky bottom-0 -mx-4 mt-4 -mb-6 flex flex-col gap-3 border-t border-line bg-ground px-4 pt-3 pb-[max(1rem,env(safe-area-inset-bottom))]"
    >
      <ErrorNotice message={errorMessage} />

      <div role="status" className="flex items-baseline justify-between gap-3">
        <div>
          <p className="font-display text-2xl font-bold">
            {rowName} {progress.row} of {project.total}
          </p>
          {project.copies !== 1 && (
            <p className="text-muted">{getCopyText(progress.copy, project.copies)}</p>
          )}
        </div>
        {sideNote}
      </div>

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
          {/* pre-line keeps the line breaks the user typed. */}
          <p className="mb-3 max-h-32 overflow-y-auto whitespace-pre-line wrap-break-word">{project.notes}</p>
        </details>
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
