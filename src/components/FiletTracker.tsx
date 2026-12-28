import { useState } from 'react'
import type { Project } from '../db/db'
import { useGrayImage } from '../hooks/useGrayImage'
import { getSquareGroups, readFilledSquares } from '../lib/chartReader'
import type { Grid } from '../lib/grid'
import { getProgress } from '../lib/progress'
import { ChartView } from './ChartView'
import { FinishedPanel } from './FinishedPanel'
import { GroupCounter } from './GroupCounter'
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
  const grayImage = useGrayImage(photo)
  const progress = getProgress(project)

  if (progress.status !== 'working') {
    return <FinishedPanel project={project} />
  }

  const filledSquares = grayImage && readFilledSquares(grayImage, grid, project.total)
  const rowSquares = filledSquares?.[progress.row - 1]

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
          hasGroups={rowSquares !== undefined}
        />
      </ChartView>

      <ProgressPanel project={project} progress={progress} sideNote={directionNote}>
        {rowSquares && (
          <GroupCounter
            projectId={project.id}
            groups={getSquareGroups(rowSquares, progress.workToward)}
            squaresDone={project.squareCount}
          />
        )}
        {!rowSquares && <SquareCounter projectId={project.id} count={project.squareCount} max={grid.cols} />}
      </ProgressPanel>
    </>
  )
}
