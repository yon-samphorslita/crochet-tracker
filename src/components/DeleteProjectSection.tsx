import { useState } from 'react'
import { deleteProject } from '../db/projects'
import { Button } from './Button'
import { ErrorNotice } from './ErrorNotice'

interface DeleteProjectSectionProps {
  projectId: string
  projectName: string
  onDeleted: () => void
}

/** Deletes a project, but only after a second tap, because it can't be undone. */
export function DeleteProjectSection({ projectId, projectName, onDeleted }: DeleteProjectSectionProps) {
  const [isConfirming, setIsConfirming] = useState(false)
  const [isDeleting, setIsDeleting] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  function cancel() {
    setErrorMessage('')
    setIsConfirming(false)
  }

  async function handleDelete() {
    setIsDeleting(true)
    setErrorMessage('')

    try {
      await deleteProject(projectId)
      onDeleted()
    } catch (error) {
      console.error('Could not delete the project', error)
      setErrorMessage('The project couldn’t be deleted. Please try again.')
      setIsDeleting(false)
    }
  }

  if (!isConfirming) {
    return (
      <section className="mt-10 border-t border-line pt-6">
        <Button variant="secondary" className="w-full" onClick={() => setIsConfirming(true)}>
          Delete project
        </Button>
      </section>
    )
  }

  return (
    <section aria-labelledby="delete-heading" className="mt-10 flex flex-col gap-3 border-t border-line pt-6">
      <h2 id="delete-heading" className="text-xl wrap-break-word">
        Delete “{projectName}”?
      </h2>
      <p id="delete-details">
        Its chart photo, notes and progress will be removed from this phone. This can’t be undone.
      </p>
      <ErrorNotice message={errorMessage} />
      <div className="flex gap-3">
        {/* Focus starts on the safe choice. */}
        <Button
          variant="secondary"
          className="grow"
          autoFocus
          aria-describedby="delete-heading delete-details"
          disabled={isDeleting}
          onClick={cancel}
        >
          Keep it
        </Button>
        <Button className="grow" disabled={isDeleting} onClick={handleDelete}>
          {isDeleting ? 'Deleting…' : 'Yes, delete'}
        </Button>
      </div>
    </section>
  )
}
