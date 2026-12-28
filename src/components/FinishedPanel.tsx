import { Link } from 'react-router'
import type { Project } from '../db/db'
import { undoRow } from '../db/projects'
import { useSaveTap } from '../hooks/useSaveTap'
import { getRowName } from '../lib/progress'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

interface FinishedPanelProps {
  project: Project
}

/** Replaces the chart once every row or round of the last copy is done. */
export function FinishedPanel({ project }: FinishedPanelProps) {
  const { errorMessage, saveTap } = useSaveTap()
  const rowName = getRowName(project.mode).toLowerCase()

  return (
    <section className="flex flex-col gap-4">
      <h2 className="text-2xl">Finished!</h2>
      <p className="text-muted">
        You worked all {project.step} {rowName}s. To make more copies, change the number in{' '}
        <Link to={`/projects/${project.id}/setup`} className="font-semibold text-berry underline">
          chart setup
        </Link>
        .
      </p>
      <ErrorNotice message={errorMessage} />
      <Button variant="secondary" onClick={() => saveTap(() => undoRow(project.id))}>
        Undo last {rowName}
      </Button>
    </section>
  )
}
