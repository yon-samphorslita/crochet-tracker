import type { GrayImage } from './chartReader'
import type { Grid } from './grid'
import { MAX_SQUARES } from './limits'

/**
 * Finds the grid of a filet chart in a photo: its edges, squares across and rows.
 *
 * Every pixel column gets a score for how much it looks like a grid line. Grid
 * lines are evenly spaced, so the longest evenly spaced series is the grid.
 * The same is done for the rows.
 */
export interface FoundGrid {
  grid: Grid
  rows: number
}

type Direction = 'columns' | 'rows'

interface Range {
  start: number
  end: number
}

interface Peak {
  position: number
  strength: number
}

interface SeriesLine {
  peak: Peak
  // How many squares lie between the first line and this one.
  squaresBefore: number
}

interface LineSeries {
  start: number
  end: number
  squareCount: number
  score: number
}

// The search needs about this size: big enough for thin lines, small enough to be quick.
export const GRID_PHOTO_SIDE_PX = 1000

// A line is compared with the pixels this far away on both sides.
const NEIGHBOR_DISTANCE = 2
// Averaging along the line hides grain in the photo.
const SMOOTHING_REACH = 3
// How different a line must be from what is beside it. Low, because lines can be light gray.
const MIN_PIXEL_DIFFERENCE = 6

const BACKGROUND_RANK = 0.4
const STRONG_LINE_RANK = 0.95
// Only the strongest part of a line counts for its position, not a blurry side.
const CORE_SHARE = 0.93
// Text and chart symbols are broken up, so they stay well below a real line.
const MIN_SHARE_OF_STRONG_LINE = 0.75
const MIN_PEAK_STRENGTH = 0.2

const SQUARE_MARGIN = 0.25
const MIN_SHARE_OF_CROSS_LINES = 0.6
const MIN_SHARE_OF_MIDDLE_LINE = 0.8

const MIN_SQUARE_SIZE_PX = 6
const MIN_SQUARES = 3
// A stain can add extra peaks between two lines, so some later peaks are tried too.
const PEAKS_TO_TRY = 5
const POSITION_TOLERANCE = 0.2
const MIN_POSITION_TOLERANCE_PX = 2

// Each round looks only inside the area found before, which leaves out text and numbers.
const SEARCH_ROUNDS = 3
// Squares on a chart can be a bit wide or tall, but not more than this.
const MAX_SQUARE_STRETCH = 2.5

export function findGrid(image: GrayImage): FoundGrid | null {
  let rowRange: Range = { start: 0, end: image.height }
  let columns: LineSeries | null = null
  let rows: LineSeries | null = null

  for (let round = 0; round < SEARCH_ROUNDS; round++) {
    columns = findLineSeries(getLineStrengths(image, 'columns', rowRange))
    if (!columns) {
      return null
    }

    rows = findLineSeries(getLineStrengths(image, 'rows', columns))
    if (!rows) {
      return null
    }
    rowRange = rows
  }

  if (!columns || !rows || !hasLikelySquares(columns, rows)) {
    return null
  }

  const fixedRows = fixEnds(image, 'rows', rows, columns)
  const fixedColumns = fixEnds(image, 'columns', columns, fixedRows)

  return {
    grid: {
      left: clampToImage(fixedColumns.start / image.width),
      right: clampToImage(fixedColumns.end / image.width),
      top: clampToImage(fixedRows.start / image.height),
      bottom: clampToImage(fixedRows.end / image.height),
      cols: fixedColumns.squareCount,
    },
    rows: fixedRows.squareCount,
  }
}

function hasLikelySquares(columns: LineSeries, rows: LineSeries): boolean {
  const width = (columns.end - columns.start) / columns.squareCount
  const height = (rows.end - rows.start) / rows.squareCount
  const stretch = Math.max(width / height, height / width)

  return stretch <= MAX_SQUARE_STRETCH
}

/** Measures which part of every pixel column (or row) looks like a line, from 0 to 1. */
function getLineStrengths(image: GrayImage, direction: Direction, range: Range): number[] {
  const isColumns = direction === 'columns'
  const length = isColumns ? image.width : image.height
  const alongStart = Math.max(0, Math.round(range.start))
  const alongEnd = Math.min(isColumns ? image.height : image.width, Math.round(range.end))
  const strengths = new Array<number>(length).fill(0)

  for (let position = NEIGHBOR_DISTANCE; position < length - NEIGHBOR_DISTANCE; position++) {
    const before = getSmoothLine(image, isColumns, position - NEIGHBOR_DISTANCE, alongStart, alongEnd)
    const middle = getSmoothLine(image, isColumns, position, alongStart, alongEnd)
    const after = getSmoothLine(image, isColumns, position + NEIGHBOR_DISTANCE, alongStart, alongEnd)
    let total = 0

    for (let index = 0; index < middle.length; index++) {
      if (isLinePixel(before[index], middle[index], after[index])) {
        total++
      }
    }

    strengths[position] = total / Math.max(1, middle.length)
  }

  return strengths
}

/** Reads one pixel column (or row), averaged along its length. */
function getSmoothLine(
  image: GrayImage,
  isColumns: boolean,
  position: number,
  alongStart: number,
  alongEnd: number,
): number[] {
  const windowSize = SMOOTHING_REACH * 2 + 1
  const values: number[] = []
  let windowTotal = 0

  for (let along = alongStart; along < alongEnd; along++) {
    windowTotal += getPixel(image, isColumns, position, along)

    const isWindowFull = along - alongStart >= windowSize - 1
    if (isWindowFull) {
      values.push(windowTotal / windowSize)
      windowTotal -= getPixel(image, isColumns, position, along - windowSize + 1)
    }
  }

  return values
}

function getPixel(image: GrayImage, isColumns: boolean, position: number, along: number): number {
  const x = isColumns ? position : along
  const y = isColumns ? along : position
  return image.pixels[y * image.width + x]
}

/**
 * Three things show a grid line: a dark line between empty squares, a light
 * line between filled squares, or the change from a filled to an empty square.
 */
function isLinePixel(before: number, middle: number, after: number): boolean {
  const darkLine = Math.min(before, after) - middle
  const lightLine = middle - Math.max(before, after)
  const colorChange = Math.abs(before - after)

  return Math.max(darkLine, lightLine, colorChange) >= MIN_PIXEL_DIFFERENCE
}

function findLineSeries(strengths: number[]): LineSeries | null {
  const peaks = findPeaks(strengths)
  let bestSeries: LineSeries | null = null

  // Try every pair of nearby peaks as the first square, and see how far it repeats.
  peaks.forEach((firstPeak, firstIndex) => {
    const lastIndex = Math.min(peaks.length - 1, firstIndex + PEAKS_TO_TRY)

    for (let secondIndex = firstIndex + 1; secondIndex <= lastIndex; secondIndex++) {
      const squareSize = peaks[secondIndex].position - firstPeak.position
      if (squareSize < MIN_SQUARE_SIZE_PX) {
        continue
      }

      const series = followSeries(peaks, firstPeak, squareSize)
      if (series && (!bestSeries || series.score > bestSeries.score)) {
        bestSeries = series
      }
    }
  })

  return bestSeries
}

/** Finds the lines. A line is often several pixels thick, so its middle is used. */
function findPeaks(strengths: number[]): Peak[] {
  const sorted = [...strengths].sort((a, b) => a - b)
  const background = sorted[Math.floor(sorted.length * BACKGROUND_RANK)]
  const strongLine = sorted[Math.floor(sorted.length * STRONG_LINE_RANK)] - background
  const minStrength = Math.max(MIN_PEAK_STRENGTH, strongLine * MIN_SHARE_OF_STRONG_LINE)
  const peaks: Peak[] = []
  let position = 0

  while (position < strengths.length) {
    const lineStart = position
    let strongest = 0

    while (position < strengths.length && strengths[position] - background >= minStrength) {
      strongest = Math.max(strongest, strengths[position] - background)
      position++
    }

    if (position > lineStart) {
      const lineStrengths = strengths.slice(lineStart, position)
      const coreStrength = background + strongest * CORE_SHARE
      const coreStart = lineStart + lineStrengths.findIndex((value) => value >= coreStrength)
      const coreEnd = lineStart + lineStrengths.findLastIndex((value) => value >= coreStrength)
      peaks.push({ position: (coreStart + coreEnd) / 2, strength: strongest })
    }

    position++
  }

  return peaks
}

/** Steps from line to line. One missing line is allowed, two in a row end the grid. */
function followSeries(peaks: Peak[], firstPeak: Peak, firstSquareSize: number): LineSeries | null {
  const lines: SeriesLine[] = [{ peak: firstPeak, squaresBefore: 0 }]
  let squareSize = firstSquareSize
  let squareCount = 0
  let lastPeak = firstPeak

  while (squareCount < MAX_SQUARES) {
    let steps = 1
    let nextPeak = findPeakNear(peaks, lastPeak.position + squareSize, squareSize)

    if (!nextPeak) {
      steps = 2
      nextPeak = findPeakNear(peaks, lastPeak.position + squareSize * 2, squareSize)
    }

    if (!nextPeak) {
      break
    }

    squareCount += steps
    lastPeak = nextPeak
    lines.push({ peak: lastPeak, squaresBefore: squareCount })
    // The average gets more exact with every line, so small errors don't add up.
    squareSize = (lastPeak.position - firstPeak.position) / squareCount
  }

  return createSeries(lines)
}

function createSeries(lines: SeriesLine[]): LineSeries | null {
  const squareCount = lines[lines.length - 1].squaresBefore

  if (squareCount < MIN_SQUARES) {
    return null
  }

  const totalStrength = lines.reduce((total, { peak }) => total + peak.strength, 0)
  const averageStrength = totalStrength / lines.length
  const missedCount = squareCount + 1 - lines.length

  const { start, squareSize } = fitEvenLines(lines)

  return {
    start,
    end: start + squareSize * squareCount,
    squareCount,
    // Missing lines cost points. Otherwise half-size squares would score just as well.
    score: totalStrength - missedCount * averageStrength,
  }
}

/** Uses all lines together (a least squares fit), so one odd line can't shift the grid. */
function fitEvenLines(lines: SeriesLine[]) {
  const averageNumber = getAverage(lines.map((line) => line.squaresBefore))
  const averagePosition = getAverage(lines.map((line) => line.peak.position))
  let sharedChange = 0
  let numberChange = 0

  for (const { peak, squaresBefore } of lines) {
    sharedChange += (squaresBefore - averageNumber) * (peak.position - averagePosition)
    numberChange += (squaresBefore - averageNumber) ** 2
  }

  const squareSize = sharedChange / numberChange
  return { start: averagePosition - squareSize * averageNumber, squareSize }
}

/**
 * Corrects the first and last squares. A real square is crossed by the lines of
 * the other direction and has an unbroken line on its outer side. Numbers and
 * titles beside the chart miss at least one of these.
 */
function fixEnds(image: GrayImage, direction: Direction, series: LineSeries, crossSeries: LineSeries): LineSeries {
  const squareSize = (series.end - series.start) / series.squareCount
  const strengths = getLineStrengths(image, direction, crossSeries)
  const minStrength = getMiddleLineStrength(strengths, series) * MIN_SHARE_OF_MIDDLE_LINE

  function isRealSquare(squareStart: number, outerLine: number): boolean {
    const square = { start: squareStart, end: squareStart + squareSize }
    const hasOuterLine = getStrengthNear(strengths, outerLine) >= minStrength
    return hasOuterLine && hasCrossLines(image, direction, square, crossSeries)
  }

  let { start, end, squareCount } = series

  while (squareCount > MIN_SQUARES && !isRealSquare(start, start)) {
    start += squareSize
    squareCount--
  }

  while (squareCount > MIN_SQUARES && !isRealSquare(end - squareSize, end)) {
    end -= squareSize
    squareCount--
  }

  while (squareCount < MAX_SQUARES && isRealSquare(start - squareSize, start - squareSize)) {
    start -= squareSize
    squareCount++
  }

  while (squareCount < MAX_SQUARES && isRealSquare(end, end + squareSize)) {
    end += squareSize
    squareCount++
  }

  return { ...series, start, end, squareCount }
}

/** The strength of a typical line of this grid. */
function getMiddleLineStrength(strengths: number[], series: LineSeries): number {
  const squareSize = (series.end - series.start) / series.squareCount
  const lineStrengths: number[] = []

  for (let lineNumber = 0; lineNumber <= series.squareCount; lineNumber++) {
    lineStrengths.push(getStrengthNear(strengths, series.start + lineNumber * squareSize))
  }

  lineStrengths.sort((a, b) => a - b)
  return lineStrengths[Math.floor(lineStrengths.length / 2)]
}

function getStrengthNear(strengths: number[], position: number): number {
  const middle = Math.round(position)
  const nearby = strengths.slice(Math.max(0, middle - NEIGHBOR_DISTANCE), middle + NEIGHBOR_DISTANCE + 1)
  return Math.max(0, ...nearby)
}

function hasCrossLines(
  image: GrayImage,
  direction: Direction,
  square: Range,
  crossSeries: LineSeries,
): boolean {
  // Only the middle of the square is read, to stay clear of its own lines.
  const margin = (square.end - square.start) * SQUARE_MARGIN
  const middle = { start: square.start + margin, end: square.end - margin }
  const length = direction === 'columns' ? image.width : image.height

  if (middle.start < 0 || middle.end > length) {
    return false
  }

  const crossSquareSize = (crossSeries.end - crossSeries.start) / crossSeries.squareCount
  let crossedCount = 0

  // The outer edges are skipped, because a border can run past the chart.
  for (let lineNumber = 1; lineNumber < crossSeries.squareCount; lineNumber++) {
    const position = Math.round(crossSeries.start + lineNumber * crossSquareSize)
    if (isLineNear(image, direction, position, middle)) {
      crossedCount++
    }
  }

  return crossedCount / (crossSeries.squareCount - 1) >= MIN_SHARE_OF_CROSS_LINES
}

function isLineNear(image: GrayImage, direction: Direction, position: number, middle: Range): boolean {
  for (let nearby = position - 1; nearby <= position + 1; nearby++) {
    const before = getStripBrightness(image, direction, nearby - NEIGHBOR_DISTANCE, middle)
    const center = getStripBrightness(image, direction, nearby, middle)
    const after = getStripBrightness(image, direction, nearby + NEIGHBOR_DISTANCE, middle)

    if (isLinePixel(before, center, after)) {
      return true
    }
  }

  return false
}

/** Averages a short piece of a crossing line, inside one square. */
function getStripBrightness(image: GrayImage, direction: Direction, crossPosition: number, middle: Range): number {
  const isColumns = direction === 'columns'
  const crossLength = isColumns ? image.height : image.width
  const safePosition = Math.min(crossLength - 1, Math.max(0, crossPosition))
  const brightnessValues: number[] = []

  for (let position = Math.ceil(middle.start); position <= Math.floor(middle.end); position++) {
    brightnessValues.push(getPixel(image, isColumns, position, safePosition))
  }

  return getAverage(brightnessValues)
}

function getAverage(values: number[]): number {
  return values.reduce((total, value) => total + value, 0) / Math.max(1, values.length)
}

function findPeakNear(peaks: Peak[], position: number, squareSize: number): Peak | null {
  const tolerance = Math.max(MIN_POSITION_TOLERANCE_PX, squareSize * POSITION_TOLERANCE)
  let closestPeak: Peak | null = null
  let closestDistance = tolerance

  for (const peak of peaks) {
    const distance = Math.abs(peak.position - position)
    if (distance <= closestDistance) {
      closestPeak = peak
      closestDistance = distance
    }
  }

  return closestPeak
}

function clampToImage(fraction: number): number {
  return Math.min(1, Math.max(0, fraction))
}
