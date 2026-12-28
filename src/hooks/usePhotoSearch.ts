import { useEffect, useState } from 'react'
import type { GrayImage } from '../lib/chartReader'
import { readGrayImage } from '../lib/image'

// Lets the "Finding…" message appear before the search keeps the phone busy.
const START_DELAY_MS = 50

/**
 * Searches a chart photo once. Undefined while searching, and null when nothing
 * was found. "search" must be a function from lib/, not one made while rendering,
 * or the search would start again on every render.
 */
export function usePhotoSearch<Result>(
  photo: Blob,
  photoSidePx: number,
  search: (image: GrayImage) => Result | null,
): Result | null | undefined {
  const [result, setResult] = useState<Result | null | undefined>(undefined)

  useEffect(() => {
    let isActive = true

    async function searchPhoto() {
      let newResult: Result | null = null

      try {
        const image = await readGrayImage(photo, photoSidePx)
        // The user may have left the page, so don't start the slow part.
        if (!isActive) {
          return
        }
        newResult = search(image)
      } catch (error) {
        console.error('Could not search the chart photo', error)
      }

      if (isActive) {
        setResult(newResult)
      }
    }

    const startTimer = setTimeout(searchPhoto, START_DELAY_MS)

    return () => {
      isActive = false
      clearTimeout(startTimer)
    }
  }, [photo, photoSidePx, search])

  return result
}
