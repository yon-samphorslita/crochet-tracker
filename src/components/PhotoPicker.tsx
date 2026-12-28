import { type ChangeEvent, useRef, useState } from 'react'
import { PhotoError, preparePhoto } from '../lib/image'
import { Button } from './Button'
import { PhotoImage } from './PhotoImage'

interface PhotoPickerProps {
  photo: Blob | null
  onPhotoReady: (photo: Blob) => void
}

export function PhotoPicker({ photo, onPhotoReady }: PhotoPickerProps) {
  const cameraInputRef = useRef<HTMLInputElement>(null)
  const galleryInputRef = useRef<HTMLInputElement>(null)
  const [isPreparing, setIsPreparing] = useState(false)
  const [errorMessage, setErrorMessage] = useState('')

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const input = event.target
    const file = input.files?.[0]
    if (!file) {
      return
    }

    setIsPreparing(true)
    setErrorMessage('')

    try {
      onPhotoReady(await preparePhoto(file))
    } catch (error) {
      if (error instanceof PhotoError) {
        setErrorMessage(error.message)
      } else {
        console.error('Could not prepare the photo', error)
        setErrorMessage('Something went wrong with that photo. Try another one.')
      }
    }

    // Clearing the input lets the user pick the same file again.
    input.value = ''
    setIsPreparing(false)
  }

  return (
    <fieldset>
      <legend className="mb-2 font-semibold">Chart photo</legend>

      {photo && (
        <PhotoImage
          photo={photo}
          alt="Your chart"
          className="mb-3 max-h-64 w-full rounded-xl border border-line bg-white object-contain"
        />
      )}

      {/* Two inputs, because some Android phones skip the camera unless "capture" is set. */}
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        hidden
        onChange={handleFileChange}
      />
      <input ref={galleryInputRef} type="file" accept="image/*" hidden onChange={handleFileChange} />

      <div className="grid grid-cols-2 gap-3">
        <Button variant="secondary" disabled={isPreparing} onClick={() => cameraInputRef.current?.click()}>
          Take photo
        </Button>
        <Button variant="secondary" disabled={isPreparing} onClick={() => galleryInputRef.current?.click()}>
          Choose photo
        </Button>
      </div>

      <p role="status" className="mt-2 text-muted empty:hidden">
        {isPreparing && 'Preparing photo…'}
      </p>
      {errorMessage && (
        <p role="alert" className="mt-2 font-semibold text-berry-dark">
          {errorMessage}
        </p>
      )}
    </fieldset>
  )
}
