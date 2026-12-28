import { describe, expect, it } from 'vitest'
import type { GrayImage } from './chartReader'
import { findGrid } from './gridFinder'

const IMAGE_WIDTH = 600
const IMAGE_HEIGHT = 700
const CHART_LEFT = 80
const CHART_TOP = 60

interface TestChart {
  cols: number
  rows: number
  squarePx: number
  lineBrightness?: number
  hasNumbers?: boolean
}

/** Draws a chart with about a third of the squares filled. */
function drawChart({ cols, rows, squarePx, lineBrightness = 150, hasNumbers = false }: TestChart): GrayImage {
  const pixels = new Uint8Array(IMAGE_WIDTH * IMAGE_HEIGHT).fill(245)

  for (let y = 0; y <= rows * squarePx + 1; y++) {
    for (let x = 0; x <= cols * squarePx + 1; x++) {
      const isLine = x % squarePx < 2 || y % squarePx < 2
      const col = Math.floor(x / squarePx)
      const row = Math.floor(y / squarePx)
      const isFilled = (col * 7 + row * 5) % 3 === 0 && col < cols && row < rows
      const squareBrightness = isFilled ? 60 : 245

      pixels[(CHART_TOP + y) * IMAGE_WIDTH + CHART_LEFT + x] = isLine ? lineBrightness : squareBrightness
    }
  }

  if (hasNumbers) {
    drawNumbersBesideRows(pixels, rows, squarePx)
  }

  return { width: IMAGE_WIDTH, height: IMAGE_HEIGHT, pixels }
}

/** Small dark blocks at the same spacing as the rows, like printed row numbers. */
function drawNumbersBesideRows(pixels: Uint8Array, rows: number, squarePx: number) {
  for (let row = 0; row < rows; row++) {
    for (let y = 5; y < squarePx - 5; y++) {
      for (let x = 0; x < 8; x++) {
        pixels[(CHART_TOP + row * squarePx + y) * IMAGE_WIDTH + CHART_LEFT - squarePx + x] = 30
      }
    }
  }
}

describe('findGrid', () => {
  it.each([
    { cols: 15, rows: 19, squarePx: 25 },
    { cols: 23, rows: 40, squarePx: 14 },
    { cols: 5, rows: 6, squarePx: 80 },
    { cols: 20, rows: 25, squarePx: 20, lineBrightness: 215 },
    { cols: 20, rows: 25, squarePx: 20, hasNumbers: true },
  ])('counts the squares of %o', (chart) => {
    const found = findGrid(drawChart(chart))!
    expect([found.grid.cols, found.rows]).toEqual([chart.cols, chart.rows])
  })

  it('finds the edges of the chart', () => {
    const { grid } = findGrid(drawChart({ cols: 15, rows: 19, squarePx: 25 }))!

    expect(Math.abs(grid.left * IMAGE_WIDTH - CHART_LEFT)).toBeLessThan(3)
    expect(Math.abs(grid.top * IMAGE_HEIGHT - CHART_TOP)).toBeLessThan(3)
    expect(Math.abs(grid.right * IMAGE_WIDTH - (CHART_LEFT + 15 * 25))).toBeLessThan(3)
    expect(Math.abs(grid.bottom * IMAGE_HEIGHT - (CHART_TOP + 19 * 25))).toBeLessThan(3)
  })

  it('returns null when there is no grid', () => {
    const pixels = new Uint8Array(IMAGE_WIDTH * IMAGE_HEIGHT).fill(245)
    expect(findGrid({ width: IMAGE_WIDTH, height: IMAGE_HEIGHT, pixels })).toBeNull()
  })
})
