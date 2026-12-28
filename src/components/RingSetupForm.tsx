import { type FormEvent, useMemo, useRef, useState } from 'react'
import type { Project } from '../db/db'
import { saveRingSetup } from '../db/projects'
import { usePhotoSearch } from '../hooks/usePhotoSearch'
import type { Point } from '../lib/grid'
import { createDefaultRing, createFoundRing, moveCenter, type Ring, toCircles } from '../lib/ring'
import { getSuggestedCount, MAX_FOUND_ROUNDS, SEARCH_PHOTO_SIDE_PX, searchRounds } from '../lib/roundFinder'
import { Button } from './Button'
import { ChartView } from './ChartView'
import { ChoiceCards } from './ChoiceCards'
import { CopiesField } from './CopiesField'
import { DragHandle } from './DragHandle'
import { ErrorNotice } from './ErrorNotice'
import { HandRoundControls, type ResizeMode } from './HandRoundControls'
import { NotesField } from './NotesField'
import { RingOverlay } from './RingOverlay'
import { RowNotesField } from './RowNotesField'
import { Stepper } from './Stepper'

type SetupMode = 'find' | 'hand'

const SETUP_CHOICES: { value: SetupMode; label: string; hint: string }[] = [
  { value: 'find', label: 'Find for me', hint: 'From the photo' },
  { value: 'hand', label: 'By hand', hint: 'With circles' },
]

interface RingSetupFormProps {
  project: Project
  photo: Blob
  onSaved: () => void
}

export function RingSetupForm({ project, photo, onSaved }: RingSetupFormProps) {
  const savedRing = project.ring
  const wasSetByHand = savedRing !== undefined && !savedRing.outlines

  const chartAreaRef = useRef<HTMLDivElement>(null)
  // Null until the photo is loaded and its shape is known.
  const [heightRatio, setHeightRatio] = useState<number | null>(null)
  const [setupMode, setSetupMode] = useState<SetupMode>(wasSetByHand ? 'hand' : 'find')

  const roundSearch = usePhotoSearch(photo, SEARCH_PHOTO_SIDE_PX, searchRounds)
  // Null until the user corrects the number.
  const [correctedCount, setCorrectedCount] = useState<number | null>(null)

  // Null until the user changes something by hand.
  const [handRing, setHandRing] = useState<Ring | null>(wasSetByHand ? savedRing : null)
  const [resizeMode, setResizeMode] = useState<ResizeMode>('all')
  const [chosenRound, setChosenRound] = useState(1)

  const [copies, setCopies] = useState(project.copies)
  const [notes, setNotes] = useState(project.notes)
  const [rowNotes, setRowNotes] = useState(project.rowNotes ?? {})
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  const foundRing = useMemo(() => {
    // Rounds that were found and saved earlier stay the same until the number is changed.
    if (savedRing?.outlines && correctedCount === null) {
      return savedRing
    }

    if (!roundSearch) {
      return null
    }

    return createFoundRing(roundSearch, correctedCount ?? getSuggestedCount(roundSearch))
  }, [savedRing, roundSearch, correctedCount])

  const ring = setupMode === 'find' ? foundRing : getHandRing()

  /** Starts from the found rounds when there are any, so there is less to change. */
  function getHandRing(): Ring | null {
    if (handRing) {
      return handRing
    }

    if (foundRing) {
      return toCircles(foundRing)
    }

    return heightRatio ? createDefaultRing(heightRatio) : null
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!ring) {
      return
    }

    setIsSaving(true)
    setErrorMessage('')

    try {
      await saveRingSetup(project.id, { ring, total: ring.radii.length, copies, notes: notes.trim(), rowNotes })
      onSaved()
    } catch (error) {
      console.error('Could not save the rounds', error)
      setErrorMessage('The rounds couldn’t be saved. Try again.')
      setIsSaving(false)
    }
  }

  function handleCenterMove(point: Point) {
    if (!ring || !heightRatio) {
      return
    }

    // The handle reports y as a fraction of the height, but rings use the width.
    setHandRing(moveCenter(ring, point.x, point.y * heightRatio, heightRatio))
  }

  function getSelectedRound(roundCount: number): number {
    // Found rounds are not resized, so none of them stands out.
    if (setupMode === 'find') {
      return 0
    }

    return resizeMode === 'all' ? roundCount : chosenRound
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <p className="text-muted">
        {setupMode === 'find'
          ? 'The app looks for the rounds in your photo. Check that the lines follow your chart.'
          : 'Drag the circle to the center of your chart, then size the rounds to match.'}
      </p>

      <ChartView
        photo={photo}
        alt={`Chart for ${project.name}`}
        areaRef={chartAreaRef}
        onPhotoLoad={setHeightRatio}
      >
        {ring && heightRatio && (
          <RingOverlay ring={ring} selectedRound={getSelectedRound(ring.radii.length)} heightRatio={heightRatio} />
        )}
        {ring && heightRatio && setupMode === 'hand' && (
          <DragHandle
            label="Center of the chart"
            position={{ x: ring.cx, y: ring.cy / heightRatio }}
            areaRef={chartAreaRef}
            onMove={handleCenterMove}
          />
        )}
      </ChartView>

      {setupMode === 'find' && !ring && (
        <p role="status" className="font-semibold">
          {roundSearch === undefined
            ? 'Finding the rounds…'
            : 'No rounds were found in this photo. Choose “By hand” to set them yourself.'}
        </p>
      )}

      {setupMode === 'find' && ring && (
        <div>
          <Stepper
            label="Rounds"
            value={ring.radii.length}
            min={1}
            max={MAX_FOUND_ROUNDS}
            onChange={setCorrectedCount}
          />
          <p className="mt-2 text-sm text-muted">
            Is this number wrong? Change it, and the lines are picked again.
          </p>
        </div>
      )}

      {setupMode === 'hand' && ring && (
        <HandRoundControls
          radii={ring.radii}
          resizeMode={resizeMode}
          chosenRound={chosenRound}
          onRadiiChange={(radii) => setHandRing({ ...ring, radii })}
          onResizeModeChange={setResizeMode}
          onChosenRoundChange={setChosenRound}
        />
      )}

      <ChoiceCards
        legend="Set up the rounds"
        name="setupMode"
        choices={SETUP_CHOICES}
        selectedValue={setupMode}
        onChange={setSetupMode}
      />

      <CopiesField
        copies={copies}
        hint="Use copies to make several motifs from the same chart."
        onChange={setCopies}
      />

      {ring && (
        <RowNotesField rowName="Round" totalRows={ring.radii.length} rowNotes={rowNotes} onChange={setRowNotes} />
      )}

      <NotesField notes={notes} onChange={setNotes} />

      <ErrorNotice message={errorMessage} />

      <Button type="submit" disabled={isSaving || !ring}>
        {isSaving ? 'Saving…' : 'Save rounds'}
      </Button>
    </form>
  )
}
