import { useState } from 'react'
import type { Project } from '../db/db'
import { getProgress } from '../lib/progress'
import type { Ring } from '../lib/ring'
import { ChartView } from './ChartView'
import { FinishedPanel } from './FinishedPanel'
import { ProgressPanel } from './ProgressPanel'
import { RingMarker } from './RingMarker'

interface LaceTrackerProps {
  project: Project
  ring: Ring
  photo: Blob
}

/** Like FiletTracker, but without a direction, because rounds are usually not turned. */
export function LaceTracker({ project, ring, photo }: LaceTrackerProps) {
  // Null until the photo is loaded and its shape is known.
  const [heightRatio, setHeightRatio] = useState<number | null>(null)
  const progress = getProgress(project)

  if (progress.status !== 'working') {
    return <FinishedPanel project={project} />
  }

  return (
    <>
      <ChartView photo={photo} alt={`Chart for ${project.name}`} onPhotoLoad={setHeightRatio}>
        {heightRatio && <RingMarker ring={ring} round={progress.row} heightRatio={heightRatio} />}
      </ChartView>

      <ProgressPanel project={project} progress={progress} />
    </>
  )
}
