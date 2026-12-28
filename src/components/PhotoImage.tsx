import { useEffect, useRef } from 'react'

interface PhotoImageProps {
  photo: Blob
  alt: string
  className?: string
  onLoad?: () => void
}

/** Shows a saved photo and frees its temporary URL when it is no longer on screen. */
export function PhotoImage({ photo, alt, className, onLoad }: PhotoImageProps) {
  const imageRef = useRef<HTMLImageElement>(null)

  useEffect(() => {
    const imageElement = imageRef.current
    if (!imageElement) {
      return
    }

    const photoUrl = URL.createObjectURL(photo)
    imageElement.src = photoUrl

    return () => URL.revokeObjectURL(photoUrl)
  }, [photo])

  return <img ref={imageRef} alt={alt} className={className} onLoad={onLoad} />
}
