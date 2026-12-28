/** Edges of the grid as 0-1 fractions of the image, so they fit any screen size. */
export interface Grid {
  left: number
  top: number
  right: number
  bottom: number
  cols: number
}

export interface Point {
  x: number
  y: number
}

export type Corner = 'topLeft' | 'topRight' | 'bottomLeft' | 'bottomRight'

// Keeps opposite corners from meeting or crossing over each other.
const MIN_GRID_SIZE = 0.05

export const DEFAULT_ROWS = 10

export const DEFAULT_GRID: Grid = {
  left: 0.1,
  top: 0.1,
  right: 0.9,
  bottom: 0.9,
  cols: 10,
}

export function isLeftCorner(corner: Corner): boolean {
  return corner === 'topLeft' || corner === 'bottomLeft'
}

export function isTopCorner(corner: Corner): boolean {
  return corner === 'topLeft' || corner === 'topRight'
}

export function getCornerPoint(grid: Grid, corner: Corner): Point {
  return {
    x: isLeftCorner(corner) ? grid.left : grid.right,
    y: isTopCorner(corner) ? grid.top : grid.bottom,
  }
}

/** Moves one corner. The two edges that meet there move too, so the grid stays a rectangle. */
export function moveCorner(grid: Grid, corner: Corner, point: Point): Grid {
  const movedGrid = { ...grid }

  if (isLeftCorner(corner)) {
    movedGrid.left = clamp(point.x, 0, grid.right - MIN_GRID_SIZE)
  } else {
    movedGrid.right = clamp(point.x, grid.left + MIN_GRID_SIZE, 1)
  }

  if (isTopCorner(corner)) {
    movedGrid.top = clamp(point.y, 0, grid.bottom - MIN_GRID_SIZE)
  } else {
    movedGrid.bottom = clamp(point.y, grid.top + MIN_GRID_SIZE, 1)
  }

  return movedGrid
}

/** Returns the lines between two edges, without the edges themselves. */
export function getInnerLines(start: number, end: number, squareCount: number): number[] {
  const squareSize = (end - start) / squareCount
  const lines: number[] = []

  for (let lineNumber = 1; lineNumber < squareCount; lineNumber++) {
    lines.push(start + squareSize * lineNumber)
  }

  return lines
}

/** Finds where a row sits on the image. Charts are read upward, so row 1 is at the bottom. */
export function getRowPosition(grid: Grid, totalRows: number, row: number) {
  const height = (grid.bottom - grid.top) / totalRows

  return {
    top: grid.bottom - height * row,
    height,
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
