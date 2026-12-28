import { getRowPosition, type Grid } from './grid'
import type { Side } from './progress'

/** A photo as brightness values from 0 (black) to 255 (white), line by line. */
export interface GrayImage {
  width: number
  height: number
  pixels: Uint8Array
}

/** Neighboring squares of the same kind, such as "3 filled". */
export interface SquareGroup {
  isFilled: boolean
  count: number
  // How many squares of the row are done after this group.
  endSquare: number
}

// Only the middle of a square is checked, so grid lines and slightly
// misplaced corners don't change the result.
const MIDDLE_START = 0.25
const MIDDLE_SIZE = 0.5
const SAMPLES_PER_SIDE = 6

// With less difference than this, the dark and light squares can't be told apart.
const MIN_BRIGHTNESS_DIFFERENCE = 40

// Enough rounds for the light/dark limit to settle.
const LIMIT_ROUNDS = 10

/**
 * Finds the filled (dark) squares of a filet chart. The first list is row 1,
 * and every row goes from left to right. Returns null for an unclear photo.
 */
export function readFilledSquares(image: GrayImage, grid: Grid, totalRows: number): boolean[][] | null {
  const brightnessRows: number[][] = []

  for (let row = 1; row <= totalRows; row++) {
    brightnessRows.push(readRowBrightness(image, grid, totalRows, row))
  }

  const darkLimit = findDarkLimit(brightnessRows.flat())
  if (darkLimit === null) {
    return null
  }

  return brightnessRows.map((row) => row.map((brightness) => brightness < darkLimit))
}

function readRowBrightness(image: GrayImage, grid: Grid, totalRows: number, row: number): number[] {
  const { top, height } = getRowPosition(grid, totalRows, row)
  const squareWidth = (grid.right - grid.left) / grid.cols
  const brightnessValues: number[] = []

  for (let col = 0; col < grid.cols; col++) {
    const left = grid.left + squareWidth * col
    brightnessValues.push(getMiddleBrightness(image, left, top, squareWidth, height))
  }

  return brightnessValues
}

/** Averages some points in the middle of one square. Sizes are fractions of the image. */
function getMiddleBrightness(
  image: GrayImage,
  left: number,
  top: number,
  width: number,
  height: number,
): number {
  let total = 0

  for (let sampleY = 0; sampleY < SAMPLES_PER_SIDE; sampleY++) {
    for (let sampleX = 0; sampleX < SAMPLES_PER_SIDE; sampleX++) {
      const x = left + width * getSamplePosition(sampleX)
      const y = top + height * getSamplePosition(sampleY)
      const pixelX = Math.min(image.width - 1, Math.floor(x * image.width))
      const pixelY = Math.min(image.height - 1, Math.floor(y * image.height))
      total += image.pixels[pixelY * image.width + pixelX]
    }
  }

  return total / (SAMPLES_PER_SIDE * SAMPLES_PER_SIDE)
}

function getSamplePosition(sampleNumber: number): number {
  return MIDDLE_START + (MIDDLE_SIZE * (sampleNumber + 0.5)) / SAMPLES_PER_SIDE
}

/**
 * Finds the brightness that separates filled from empty squares. It is worked
 * out for each photo, because a photo taken in the evening is darker overall.
 */
function findDarkLimit(brightnessValues: number[]): number | null {
  let limit = getAverage(brightnessValues)

  for (let round = 0; round < LIMIT_ROUNDS; round++) {
    const currentLimit = limit
    const darkValues = brightnessValues.filter((brightness) => brightness < currentLimit)
    const lightValues = brightnessValues.filter((brightness) => brightness >= currentLimit)

    if (darkValues.length === 0 || lightValues.length === 0) {
      return null
    }

    const darkAverage = getAverage(darkValues)
    const lightAverage = getAverage(lightValues)

    if (lightAverage - darkAverage < MIN_BRIGHTNESS_DIFFERENCE) {
      return null
    }

    limit = (darkAverage + lightAverage) / 2
  }

  return limit
}

function getAverage(values: number[]): number {
  const total = values.reduce((sum, value) => sum + value, 0)
  return total / values.length
}

/** Groups the squares of one row in the order they are worked. */
export function getSquareGroups(rowSquares: boolean[], workToward: Side): SquareGroup[] {
  // Rows are stored left to right, so working toward the left starts at the end.
  const workedSquares = workToward === 'left' ? [...rowSquares].reverse() : rowSquares
  const groups: SquareGroup[] = []

  workedSquares.forEach((isFilled, index) => {
    const lastGroup = groups[groups.length - 1]

    if (lastGroup && lastGroup.isFilled === isFilled) {
      lastGroup.count++
      lastGroup.endSquare = index + 1
    } else {
      groups.push({ isFilled, count: 1, endSquare: index + 1 })
    }
  })

  return groups
}

/** Whether the first square worked in a row is filled. */
export function isFirstSquareFilled(rowSquares: boolean[], workToward: Side): boolean {
  const firstIndex = workToward === 'left' ? rowSquares.length - 1 : 0
  return rowSquares[firstIndex]
}

/** The group being worked now, or -1 when every square of the row is done. */
export function getCurrentGroupIndex(groups: SquareGroup[], squaresDone: number): number {
  return groups.findIndex((group) => squaresDone < group.endSquare)
}

/** The number of squares done after finishing the current group. */
export function getNextGroupEnd(groups: SquareGroup[], squaresDone: number): number {
  const currentGroup = groups[getCurrentGroupIndex(groups, squaresDone)]
  return currentGroup?.endSquare ?? squaresDone
}

/** The number of squares done when going back to the start of the group before. */
export function getPreviousGroupEnd(groups: SquareGroup[], squaresDone: number): number {
  const earlierEnds = groups.map((group) => group.endSquare).filter((end) => end < squaresDone)
  return Math.max(0, ...earlierEnds)
}
