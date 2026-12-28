import { describe, expect, it } from 'vitest'
import type { GrayImage } from './chartReader'
import { getSuggestedCount, OUTLINE_POINTS, pickOutlines, searchRounds } from './roundFinder'

const IMAGE_SIZE = 500
const CENTER_X = 260
const CENTER_Y = 235
const LINE_WIDTH = 3

type Shape = (dx: number, dy: number) => number

const circleShape: Shape = (dx, dy) => Math.hypot(dx, dy)
const squareShape: Shape = (dx, dy) => Math.max(Math.abs(dx), Math.abs(dy))

/** Draws one dark line per round, with short stitches between them. */
function drawChart(sizes: number[], shape: Shape): GrayImage {
  const pixels = new Uint8Array(IMAGE_SIZE * IMAGE_SIZE).fill(240)

  for (let y = 0; y < IMAGE_SIZE; y++) {
    for (let x = 0; x < IMAGE_SIZE; x++) {
      const dx = x - CENTER_X
      const dy = y - CENTER_Y
      const size = shape(dx, dy)
      const isRound = sizes.some((roundSize) => Math.abs(size - roundSize) < LINE_WIDTH)

      // 24 stitches around, only inside the chart.
      const stitchAngle = ((Math.atan2(dy, dx) * 24) / (2 * Math.PI) + 24) % 1
      const isStitch = stitchAngle < 0.08 && size > sizes[0] && size < sizes[sizes.length - 1]

      if (isRound || isStitch) {
        pixels[y * IMAGE_SIZE + x] = 40
      }
    }
  }

  return { width: IMAGE_SIZE, height: IMAGE_SIZE, pixels }
}

describe('searchRounds', () => {
  it('finds the center and unevenly spaced rounds', () => {
    const search = searchRounds(drawChart([40, 75, 130, 160, 215], circleShape))!

    expect(Math.abs(search.cx * IMAGE_SIZE - CENTER_X)).toBeLessThan(4)
    expect(Math.abs(search.cy * IMAGE_SIZE - CENTER_Y)).toBeLessThan(4)
    expect(getSuggestedCount(search)).toBe(5)

    const distances = pickOutlines(search, 5).map((outline) => outline[90] * IMAGE_SIZE)
    const expectedDistances = [40, 75, 130, 160, 215]
    distances.forEach((distance, index) => {
      expect(Math.abs(distance - expectedDistances[index])).toBeLessThan(8)
    })
  })

  it('follows square rounds into their corners', () => {
    const search = searchRounds(drawChart([50, 100, 150], squareShape))!
    expect(getSuggestedCount(search)).toBe(3)

    const [, middleRound] = pickOutlines(search, 3)
    const sideDistance = middleRound[0] * IMAGE_SIZE
    const cornerDistance = middleRound[45] * IMAGE_SIZE
    expect(Math.abs(sideDistance - 100)).toBeLessThan(8)
    expect(cornerDistance).toBeGreaterThan(125)
  })

  it('returns null for an empty photo', () => {
    const pixels = new Uint8Array(IMAGE_SIZE * IMAGE_SIZE).fill(240)
    expect(searchRounds({ width: IMAGE_SIZE, height: IMAGE_SIZE, pixels })).toBeNull()
  })
})

describe('pickOutlines', () => {
  const createOutline = (distance: number) => new Array<number>(OUTLINE_POINTS).fill(distance)
  const search = {
    cx: 0.5,
    cy: 0.5,
    outerOutline: createOutline(0.4),
    innerOutlines: [
      { outline: createOutline(0.3), clarity: 0.9 },
      { outline: createOutline(0.1), clarity: 0.5 },
    ],
  }
  const getDistances = (roundCount: number) => pickOutlines(search, roundCount).map((outline) => outline[0])

  it('sorts the rounds from the center outward', () => {
    expect(getDistances(3)).toEqual([0.1, 0.3, 0.4])
  })

  it('keeps the clearest lines when fewer rounds are wanted', () => {
    expect(getDistances(2)).toEqual([0.3, 0.4])
    expect(getDistances(1)).toEqual([0.4])
  })

  it('splits the widest gap when more rounds are wanted', () => {
    expect(getDistances(4)).toEqual([0.1, 0.2, 0.3, 0.4])
  })
})
