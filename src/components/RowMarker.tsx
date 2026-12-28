import { type CSSProperties, useEffect, useRef } from 'react'
import { getRowPosition, type Grid } from '../lib/grid'
import type { Side } from '../lib/progress'

interface RowMarkerProps {
  grid: Grid
  totalRows: number
  row: number
  workToward: Side
  // The page can only scroll to the right place once the photo has its height.
  isPhotoLoaded: boolean
  // The controls grow when the groups appear, which can cover the current row.
  hasGroups: boolean
}

/** Highlights the current row, fades the finished rows and shows the direction. */
export function RowMarker({ grid, totalRows, row, workToward, isPhotoLoaded, hasGroups }: RowMarkerProps) {
  const currentRowRef = useRef<HTMLDivElement>(null)
  const { top, height } = getRowPosition(grid, totalRows, row)
  const rowBottom = top + height

  useEffect(() => {
    if (isPhotoLoaded) {
      // "nearest" only scrolls when the row is off screen or behind the controls.
      currentRowRef.current?.scrollIntoView({ block: 'nearest' })
    }
  }, [row, isPhotoLoaded, hasGroups])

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
      {/* The large bottom scroll margin keeps the row above the sticky controls. */}
      <div
        ref={currentRowRef}
        data-testid="current-row"
        className="absolute scroll-mt-16 scroll-mb-96 bg-marker/20 outline-2 outline-marker"
        style={{ ...gridSides, top: toPercent(top), height: toPercent(height) }}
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
