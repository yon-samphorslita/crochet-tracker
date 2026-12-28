import { useState } from 'react'
import type { Project } from '../db/db'
import { useGrayImage } from '../hooks/useGrayImage'
import { getSquareGroups, isFirstSquareFilled, readFilledSquares } from '../lib/chartReader'
import { DEFAULT_CHAIN_GAP, FIRST_DC_CHAINS } from '../lib/filetPattern'
import type { Grid } from '../lib/grid'
import { getProgress } from '../lib/progress'
import { ChartView } from './ChartView'
import { FinishedPanel } from './FinishedPanel'
import { FoundationNote } from './FoundationNote'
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
  const [controlsHeight, setControlsHeight] = useState(0)
  const grayImage = useGrayImage(photo)
  const progress = getProgress(project)

  if (progress.status !== 'working') {
    return <FinishedPanel project={project} />
  }

  const filledSquares = grayImage && readFilledSquares(grayImage, grid, project.total)
  const rowSquares = filledSquares?.[progress.row - 1]

  const chainGap = project.chainGap ?? DEFAULT_CHAIN_GAP
  // Only the very first row grows out of a chain. Later copies continue the same piece.
  const isFoundationRow = project.step === 0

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
          controlsHeight={controlsHeight}
        />
      </ChartView>

      <ProgressPanel project={project} progress={progress} sideNote={directionNote} onHeightChange={setControlsHeight}>
        {isFoundationRow && (
          <FoundationNote
            squares={grid.cols}
            chainGap={chainGap}
            isFirstSquareFilled={rowSquares ? isFirstSquareFilled(rowSquares, progress.workToward) : null}
          />
        )}
        {!isFoundationRow && (
          <p className="text-sm text-muted">Start with ch {FIRST_DC_CHAINS}. It counts as the first dc.</p>
        )}
        {rowSquares && (
          <GroupCounter
            projectId={project.id}
            groups={getSquareGroups(rowSquares, progress.workToward)}
            squaresDone={project.squareCount}
            chainGap={chainGap}
          />
        )}
        {!rowSquares && <SquareCounter projectId={project.id} count={project.squareCount} max={grid.cols} />}
      </ProgressPanel>
    </>
  )
}
