import { type CSSProperties, useEffect, useRef } from 'react'
import { getRowPosition, type Grid } from '../lib/grid'
import type { Side } from '../lib/progress'

const SPACE_ABOVE_CONTROLS_PX = 32

interface RowMarkerProps {
  grid: Grid
  totalRows: number
  row: number
  workToward: Side
  // The page can only scroll to the right place once the photo has its height.
  isPhotoLoaded: boolean
  // The height of the controls that stick to the bottom and can cover the current row.
  controlsHeight: number
}

/** Highlights the current row, fades the finished rows and shows the direction. */
export function RowMarker({ grid, totalRows, row, workToward, isPhotoLoaded, controlsHeight }: RowMarkerProps) {
  const currentRowRef = useRef<HTMLDivElement>(null)
  const { top, height } = getRowPosition(grid, totalRows, row)
  const rowBottom = top + height

  useEffect(() => {
    if (isPhotoLoaded) {
      // "nearest" only scrolls when the row is off screen or behind the controls.
      currentRowRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [row, isPhotoLoaded, controlsHeight])

  const gridSides: CSSProperties = {
    left: toPercent(grid.left),
    width: toPercent(grid.right - grid.left),
  }

  return (
    <div className="pointer-events-none absolute inset-0" aria-hidden="true">
      <div
        className="absolute bg-white/75"
        style={{ ...gridSides, top: toPercent(rowBottom), height: toPercent(grid.bottom - rowBottom) }}
      />
      {/* The bottom scroll margin keeps the row above the sticky controls. */}
      <div
        ref={currentRowRef}
        data-testid="current-row"
        className="absolute scroll-mt-16 bg-marker/20 outline-2 outline-marker"
        style={{
          ...gridSides,
          top: toPercent(top),
          height: toPercent(height),
          scrollMarginBottom: controlsHeight + SPACE_ABOVE_CONTROLS_PX,
        }}
      />
      <div
        className="absolute flex size-6 -translate-y-1/2 items-center justify-center rounded-full bg-marker font-bold text-white"
        style={{ left: getArrowLeft(grid, workToward), top: toPercent(top + height / 2) }}
      >
        {workToward === 'left' ? '←' : '→'}
      </div>
    </div>
  )
}

/**
 * Puts the arrow just outside the edge where the row starts, so it doesn't
 * cover a square. The limits keep it on screen when the photo has no margin:
 * the arrow is 24 px wide and the page has 16 px of space beside the photo.
 */
function getArrowLeft(grid: Grid, workToward: Side): string {
  if (workToward === 'right') {
    return `max(-16px, calc(${toPercent(grid.left)} - 26px))`
  }

  return `min(calc(100% - 8px), calc(${toPercent(grid.right)} + 2px))`
}

function toPercent(fraction: number): string {
  return `${fraction * 100}%`
}
