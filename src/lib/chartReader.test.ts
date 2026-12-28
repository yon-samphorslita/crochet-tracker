import { describe, expect, it } from 'vitest'
import {
  getCurrentGroupIndex,
  getNextGroupEnd,
  getPreviousGroupEnd,
  getSquareGroups,
  isFirstSquareFilled,
  type GrayImage,
  readFilledSquares,
} from './chartReader'
import type { Grid } from './grid'

const SQUARE_PX = 20
const grid: Grid = { left: 0, top: 0, right: 1, bottom: 1, cols: 4 }

// Written like a chart: the last line is row 1.
const CHART = [
  '#..#', //
  '.##.',
  '##.#',
]

function drawChart(darkBrightness: number, lightBrightness: number): GrayImage {
  const width = CHART[0].length * SQUARE_PX
  const height = CHART.length * SQUARE_PX
  const pixels = new Uint8Array(width * height)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const square = CHART[Math.floor(y / SQUARE_PX)][Math.floor(x / SQUARE_PX)]
      const isLine = x % SQUARE_PX === 0 || y % SQUARE_PX === 0
      const squareBrightness = square === '#' ? darkBrightness : lightBrightness
      pixels[y * width + x] = isLine ? 128 : squareBrightness
    }
  }

  return { width, height, pixels }
}

const EXPECTED_ROWS = [
  [true, true, false, true],
  [false, true, true, false],
  [true, false, false, true],
]

describe('readFilledSquares', () => {
  it('reads the chart from the bottom row up', () => {
    expect(readFilledSquares(drawChart(60, 250), grid, 3)).toEqual(EXPECTED_ROWS)
  })

  it('works on a dark photo', () => {
    expect(readFilledSquares(drawChart(20, 100), grid, 3)).toEqual(EXPECTED_ROWS)
  })

  it('works when the corners are a little off', () => {
    const shiftedGrid = { ...grid, left: 0.04, top: 0.05 }
    expect(readFilledSquares(drawChart(60, 250), shiftedGrid, 3)).toEqual(EXPECTED_ROWS)
  })

  it('returns null when filled and empty look the same', () => {
    expect(readFilledSquares(drawChart(200, 210), grid, 3)).toBeNull()
    expect(readFilledSquares(drawChart(200, 200), grid, 3)).toBeNull()
  })
})

describe('getSquareGroups', () => {
  it('groups neighbors from left to right', () => {
    expect(getSquareGroups([true, true, false, true], 'right')).toEqual([
      { isFilled: true, count: 2, endSquare: 2 },
      { isFilled: false, count: 1, endSquare: 3 },
      { isFilled: true, count: 1, endSquare: 4 },
    ])
  })

  it('starts from the right when working toward the left', () => {
    expect(getSquareGroups([true, true, false, true], 'left')).toEqual([
      { isFilled: true, count: 1, endSquare: 1 },
      { isFilled: false, count: 1, endSquare: 2 },
      { isFilled: true, count: 2, endSquare: 4 },
    ])
  })
})

describe('isFirstSquareFilled', () => {
  it('looks at the side where the row starts', () => {
    expect(isFirstSquareFilled([true, false], 'right')).toBe(true)
    expect(isFirstSquareFilled([true, false], 'left')).toBe(false)
  })
})

describe('moving between groups', () => {
  // Ends at 2, 3 and 4.
  const groups = getSquareGroups([true, true, false, true], 'right')

  it('finds the current group', () => {
    expect(getCurrentGroupIndex(groups, 0)).toBe(0)
    expect(getCurrentGroupIndex(groups, 2)).toBe(1)
    expect(getCurrentGroupIndex(groups, 4)).toBe(-1)
  })

  it('goes to the end of the current group and stops at the end of the row', () => {
    expect(getNextGroupEnd(groups, 0)).toBe(2)
    expect(getNextGroupEnd(groups, 1)).toBe(2)
    expect(getNextGroupEnd(groups, 4)).toBe(4)
  })

  it('goes back one group and stops at 0', () => {
    expect(getPreviousGroupEnd(groups, 4)).toBe(3)
    expect(getPreviousGroupEnd(groups, 2)).toBe(0)
    expect(getPreviousGroupEnd(groups, 0)).toBe(0)
  })
})
