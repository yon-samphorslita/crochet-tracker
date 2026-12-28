import { getInnerLines, getRowPosition, type Grid } from '../lib/grid'

interface GridOverlayProps {
  grid: Grid
  rows: number
}

/** Draws the grid over the chart and shades row 1. */
export function GridOverlay({ grid, rows }: GridOverlayProps) {
  const width = grid.right - grid.left
  const height = grid.bottom - grid.top
  const columnLines = getInnerLines(grid.left, grid.right, grid.cols)
  const rowLines = getInnerLines(grid.top, grid.bottom, rows)
  const firstRow = getRowPosition(grid, rows, 1)

  // The 0-1 viewBox matches the grid fractions, so no pixel math is needed.
  // non-scaling-stroke keeps lines thin even though the viewBox is stretched.
  return (
    <svg
      viewBox="0 0 1 1"
      preserveAspectRatio="none"
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 size-full fill-none stroke-berry"
    >
      <rect
        x={grid.left}
        y={firstRow.top}
        width={width}
        height={firstRow.height}
        className="fill-berry/35 stroke-none"
      />
      {columnLines.map((x, index) => (
        <line key={index} x1={x} x2={x} y1={grid.top} y2={grid.bottom} vectorEffect="non-scaling-stroke" />
      ))}
      {rowLines.map((y, index) => (
        <line key={index} x1={grid.left} x2={grid.right} y1={y} y2={y} vectorEffect="non-scaling-stroke" />
      ))}
      <rect
        x={grid.left}
        y={grid.top}
        width={width}
        height={height}
        strokeWidth={2}
        vectorEffect="non-scaling-stroke"
      />
    </svg>
  )
}
