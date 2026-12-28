import { type FormEvent, useState } from 'react'
import type { Mode } from '../db/db'
import { createProject } from '../db/projects'
import { Button } from './Button'
import { PhotoPicker } from './PhotoPicker'

const MAX_NAME_LENGTH = 80

const MODE_OPTIONS: { value: Mode; label: string; hint: string }[] = [
  { value: 'filet', label: 'Filet', hint: 'Worked in rows' },
  { value: 'lace', label: 'Lace', hint: 'Worked in rounds' },
]

interface AddProjectFormProps {
  onCreated: (projectId: string) => void
  onCancel: () => void
}

export function AddProjectForm({ onCreated, onCancel }: AddProjectFormProps) {
  const [name, setName] = useState('')
  const [mode, setMode] = useState<Mode>('filet')
  const [photo, setPhoto] = useState<Blob | null>(null)
  const [isSaving, setIsSaving] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  function handlePhotoReady(newPhoto: Blob) {
    setPhoto(newPhoto)
    // The old message may have been asking for this photo.
    setErrorMessage('')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    const trimmedName = name.trim()
    if (!trimmedName) {
      setErrorMessage('Give your project a name.')
      return
    }

    if (!photo) {
      setErrorMessage('Add a photo of your chart.')
      return
    }

    setIsSaving(true)
    setErrorMessage('')

    try {
      const projectId = await createProject({ name: trimmedName, mode, photo })
      onCreated(projectId)
    } catch (error) {
      console.error('Could not save the project', error)
      setErrorMessage('The project couldn’t be saved. Check that your phone has free space, then try again.')
      setIsSaving(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-6">
      <h1 className="text-3xl">New project</h1>

      <label className="flex flex-col gap-2 font-semibold">
        Name
        <input
          type="text"
          value={name}
          maxLength={MAX_NAME_LENGTH}
          autoComplete="off"
          onChange={(event) => setName(event.target.value)}
          className="min-h-11 rounded-xl border border-muted bg-white px-3 text-base font-normal"
        />
      </label>

      <fieldset>
        <legend className="mb-2 font-semibold">Chart type</legend>
        <div className="grid grid-cols-2 gap-3">
          {MODE_OPTIONS.map((option) => (
            <label
              key={option.value}
              className="flex cursor-pointer items-start gap-3 rounded-xl border border-line bg-white p-3 has-checked:border-berry has-checked:bg-soft"
            >
              <input
                type="radio"
                name="mode"
                value={option.value}
                checked={mode === option.value}
                onChange={() => setMode(option.value)}
                className="mt-1 size-4 shrink-0 accent-berry"
              />
              <span>
                <span className="block font-semibold">{option.label}</span>
                <span className="block text-sm text-muted">{option.hint}</span>
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <PhotoPicker photo={photo} onPhotoReady={handlePhotoReady} />

      {errorMessage && (
        <p role="alert" className="font-semibold text-berry-dark">
          {errorMessage}
        </p>
      )}

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={isSaving} onClick={onCancel}>
          Cancel
        </Button>
        <Button type="submit" disabled={isSaving}>
          {isSaving ? 'Saving…' : 'Save project'}
        </Button>
      </div>
    </form>
  )
}
