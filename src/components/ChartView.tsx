import type { ReactNode, Ref } from 'react'
import { PhotoImage } from './PhotoImage'

interface ChartViewProps {
  photo: Blob
  alt: string
  // Points at the exact photo area, for turning finger positions into fractions.
  areaRef?: Ref<HTMLDivElement>
  onPhotoLoad?: (heightRatio: number) => void
  children?: ReactNode
}

/** The chart photo, with room for overlays that are placed on top of it. */
export function ChartView({ photo, alt, areaRef, onPhotoLoad, children }: ChartViewProps) {
  return (
    <div ref={areaRef} className="relative bg-white">
      <PhotoImage photo={photo} alt={alt} className="block w-full" onLoad={onPhotoLoad} />
      {children}
    </div>
  )
}
