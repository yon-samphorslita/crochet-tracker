import { useState } from 'react'
import { Link } from 'react-router'
import type { Project } from '../db/db'
import { completeRow, saveSquareCount, undoRow } from '../db/projects'
import type { Grid } from '../lib/grid'
import { getProgress } from '../lib/progress'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { RowMarker } from './RowMarker'
import { SquareCounter } from './SquareCounter'

interface FiletTrackerProps {
  project: Project
  grid: Grid
  photo: Blob
}

export function FiletTracker({ project, grid, photo }: FiletTrackerProps) {
  const [isPhotoLoaded, setIsPhotoLoaded] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')
  const progress = getProgress(project)

  // Every tap is saved right away. The screen then updates from the database,
  // so it never shows progress that wasn't saved.
  async function saveTap(save: () => Promise<void>) {
    try {
      await save()
      setErrorMessage('')
    } catch (error) {
      console.error('Could not save progress', error)
      setErrorMessage('That tap wasn’t saved. Try again.')
    }
  }

  const errorNotice = errorMessage && (
    <p role="alert" className="mb-2 font-semibold text-berry-dark">
      {errorMessage}
    </p>
  )

  if (progress.status !== 'working') {
    return (
      <section>
        <h2 className="mb-2 text-2xl">Finished!</h2>
        <p className="mb-6 text-muted">
          You worked all {project.step} rows. To make more copies, change the number in{' '}
          <Link to={`/projects/${project.id}/setup`} className="font-semibold text-berry underline">
            chart setup
          </Link>
          .
        </p>
        {errorNotice}
        <Button variant="secondary" className="w-full" onClick={() => saveTap(() => undoRow(project.id))}>
          Undo last row
        </Button>
      </section>
    )
  }

  return (
    <>
      <ChartView photo={photo} alt={`Chart for ${project.name}`} onPhotoLoad={() => setIsPhotoLoaded(true)}>
        <RowMarker
          grid={grid}
          totalRows={project.total}
          row={progress.row}
          workToward={progress.workToward}
          isPhotoLoaded={isPhotoLoaded}
        />
      </ChartView>

      <section
        aria-label="Progress"
        className="sticky bottom-0 -mx-4 mt-4 -mb-6 border-t border-line bg-ground px-4 pt-3 pb-4"
      >
        {errorNotice}

        <div role="status" className="mb-3 flex items-baseline justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-bold">
              Row {progress.row} of {project.total}
            </p>
            {project.copies !== 1 && (
              <p className="text-muted">{getCopyText(progress.copy, project.copies)}</p>
            )}
          </div>
          <p className="shrink-0 font-semibold text-marker">
            {progress.workToward === 'left' ? '← Work left' : 'Work right →'}
          </p>
        </div>

        <SquareCounter
          count={project.squareCount}
          max={grid.cols}
          onChange={(change) => saveTap(() => saveSquareCount(project.id, change))}
        />

        <div className="mt-3 flex gap-3">
          <Button
            variant="secondary"
            disabled={project.step === 0}
            onClick={() => saveTap(() => undoRow(project.id))}
          >
            Undo
          </Button>
          {/* 76 px tall, so it is easy to hit without looking up from the work. */}
          <Button className="h-19 grow text-xl" onClick={() => saveTap(() => completeRow(project.id))}>
            Next row
          </Button>
        </div>
      </section>
    </>
  )
}

function getCopyText(copy: number, copies: number | null): string {
  if (copies === null) {
    return `Copy ${copy}`
  }

  return `Copy ${copy} of ${copies}`
}
