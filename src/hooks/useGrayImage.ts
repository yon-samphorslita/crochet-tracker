import { useEffect, useState } from 'react'
import type { GrayImage } from '../lib/chartReader'
import { readGrayImage } from '../lib/image'

/** Loads the pixels of a photo once. Null until they are ready, or if that fails. */
export function useGrayImage(photo: Blob): GrayImage | null {
  const [grayImage, setGrayImage] = useState<GrayImage | null>(null)

  useEffect(() => {
    let isActive = true

    async function loadPixels() {
      try {
        const newImage = await readGrayImage(photo)
        // The user may have left the page while the photo was loading.
        if (isActive) {
          setGrayImage(newImage)
        }
      } catch (error) {
        // Tracking still works without this, so the user doesn't need an error.
        console.warn('Could not read the chart squares', error)
      }
    }

    loadPixels()

    return () => {
      isActive = false
    }
  }, [photo])

  return grayImage
}
