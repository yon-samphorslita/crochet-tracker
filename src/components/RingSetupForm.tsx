import { type FormEvent, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { saveRingSetup } from '../db/projects'
import type { Point } from '../lib/grid'
import { MAX_ROUNDS } from '../lib/limits'
import {
  createDefaultRing,
  getEvenRadii,
  getOuterRadius,
  getRoundLimits,
  MAX_RADIUS,
  MIN_OUTER_RADIUS,
  moveCenter,
  type Ring,
  scaleRadii,
  setRoundRadius,
} from '../lib/ring'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { ChoiceCards } from './ChoiceCards'
import { CopiesField } from './CopiesField'
import { DragHandle } from './DragHandle'
import { ErrorNotice } from './ErrorNotice'
import { NotesField } from './NotesField'
import { RingOverlay } from './RingOverlay'
import { SizeSlider } from './SizeSlider'
import { Stepper } from './Stepper'

type ResizeMode = 'all' | 'one'

const RESIZE_CHOICES: { value: ResizeMode; label: string; hint: string }[] = [
  { value: 'all', label: 'All rounds', hint: 'Do this first' },
  { value: 'one', label: 'One round', hint: 'For uneven rounds' },
]

interface RingSetupFormProps {
  project: Project
  photo: Blob
  onSaved: () => void
}

export function RingSetupForm({ project, photo, onSaved }: RingSetupFormProps) {
  const chartAreaRef = useRef<HTMLDivElement>(null)
  // Both are null until the photo is loaded, because the center depends on its shape.
  const [heightRatio, setHeightRatio] = useState<number | null>(null)
  const [ring, setRing] = useState<Ring | null>(project.ring ?? null)
  const [resizeMode, setResizeMode] = useState<ResizeMode>('all')
  const [chosenRound, setChosenRound] = useState(1)
  const [copies, setCopies] = useState(project.copies)
  const [notes, setNotes] = useState(project.notes)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  function handlePhotoLoad(loadedHeightRatio: number) {
    setHeightRatio(loadedHeightRatio)
    setRing((currentRing) => currentRing ?? createDefaultRing(loadedHeightRatio))
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ring) {
      return
    }

    setIsSaving(true)
    setErrorMessage('')

    try {
      await saveRingSetup(project.id, { ring, total: ring.radii.length, copies, notes: notes.trim() })
      onSaved()
    } catch (error) {
      console.error('Could not save the rounds', error)
      setErrorMessage('The rounds couldn’t be saved. Try again.')
      setIsSaving(false)
    }
  }

  function handleCenterMove(point: Point) {
    if (!heightRatio) {
      return
    }

    // The handle reports y as a fraction of the height, but rings use the width.
    const cy = point.y * heightRatio
    setRing((currentRing) => currentRing && moveCenter(currentRing, point.x, cy, heightRatio))
  }

  function changeRadii(getNewRadii: (radii: number[]) => number[]) {
    setRing((currentRing) => currentRing && { ...currentRing, radii: getNewRadii(currentRing.radii) })
  }

  function handleRoundCountChange(roundCount: number) {
    changeRadii((radii) => getEvenRadii(roundCount, getOuterRadius(radii)))
    // The chosen round may not exist any more.
    setChosenRound((currentRound) => Math.min(currentRound, roundCount))
  }

  const roundCount = ring?.radii.length ?? 0
  const selectedRound = resizeMode === 'all' ? roundCount : chosenRound

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <p className="text-muted">
        Drag the circle to the center of your chart, then size the rounds to match. Pinch the chart to zoom in.
      </p>

      <ChartView
        photo={photo}
        alt={`Chart for ${project.name}`}
        areaRef={chartAreaRef}
        onPhotoLoad={handlePhotoLoad}
      >
        {ring && heightRatio && (
          <>
            <RingOverlay ring={ring} selectedRound={selectedRound} heightRatio={heightRatio} />
            <DragHandle
              label="Center of the chart"
              position={{ x: ring.cx, y: ring.cy / heightRatio }}
              areaRef={chartAreaRef}
              onMove={handleCenterMove}
            />
          </>
        )}
      </ChartView>

      {ring && (
        <>
          {/* The slider comes first, so the chart stays in view while resizing. */}
          {resizeMode === 'all' && (
            <SizeSlider
              label="Size of all rounds"
              value={getOuterRadius(ring.radii)}
              min={MIN_OUTER_RADIUS}
              max={MAX_RADIUS}
              onChange={(radius) => changeRadii((radii) => scaleRadii(radii, radius))}
            />
          )}

          {resizeMode === 'one' && (
            <>
              <SizeSlider
                label={`Size of round ${chosenRound}`}
                value={ring.radii[chosenRound - 1]}
                {...getRoundLimits(ring.radii, chosenRound)}
                onChange={(radius) => changeRadii((radii) => setRoundRadius(radii, chosenRound, radius))}
              />
              <Stepper
                label="Round to change"
                value={chosenRound}
                min={1}
                max={roundCount}
                onChange={setChosenRound}
              />
            </>
          )}

          <ChoiceCards
            legend="Change the size of"
            name="resizeMode"
            choices={RESIZE_CHOICES}
            selectedValue={resizeMode}
            onChange={setResizeMode}
          />

          <div>
            <Stepper label="Rounds" value={roundCount} min={1} max={MAX_ROUNDS} onChange={handleRoundCountChange} />
            <p className="mt-2 text-sm text-muted">Changing this spaces all rounds evenly again.</p>
          </div>
        </>
      )}

      <CopiesField
        copies={copies}
        hint="Use copies to make several motifs from the same chart."
        onChange={setCopies}
      />

      <NotesField notes={notes} onChange={setNotes} />

      <ErrorNotice message={errorMessage} />

      <Button type="submit" disabled={isSaving || !ring}>
        {isSaving ? 'Saving…' : 'Save rounds'}
      </Button>
    </form>
  )
}
