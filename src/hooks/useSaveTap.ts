import { useState } from 'react'

/**
 * Saves a tap right away and keeps an error message if that fails. The screen
 * updates from the database, so it never shows progress that wasn't saved.
 */
export function useSaveTap() {
  const [errorMessage, setErrorMessage] = useState('')

  async function saveTap(save: () => Promise<void>) {
    try {
      await save()
      setErrorMessage('')
    } catch (error) {
      console.error('Could not save progress', error)
      setErrorMessage('That tap wasn’t saved. Try again.')
    }
  }

  return { errorMessage, saveTap }
}
