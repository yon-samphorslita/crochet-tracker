import { useState } from 'react'
import type { Project } from '../db/db'
import type { Grid } from '../lib/grid'
import { getProgress } from '../lib/progress'
import { ChartView } from './ChartView'
import { FinishedPanel } from './FinishedPanel'
import { ProgressPanel } from './ProgressPanel'
import { RowMarker } from './RowMarker'
import { SquareCounter } from './SquareCounter'

interface FiletTrackerProps {
  project: Project
  grid: Grid
  photo: Blob
}

export function FiletTracker({ project, grid, photo }: FiletTrackerProps) {
  const [isPhotoLoaded, setIsPhotoLoaded] = useState(false)
  const progress = getProgress(project)

  if (progress.status !== 'working') {
    return <FinishedPanel project={project} />
  }

  const directionNote = (
    <p className="shrink-0 font-semibold text-marker">
      {progress.workToward === 'left' ? '← Work left' : 'Work right →'}
    </p>
  )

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

      <ProgressPanel project={project} progress={progress} sideNote={directionNote}>
        <SquareCounter projectId={project.id} count={project.squareCount} max={grid.cols} />
      </ProgressPanel>
    </>
  )
}
