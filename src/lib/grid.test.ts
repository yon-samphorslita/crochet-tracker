import { describe, expect, it } from 'vitest'
import { getCornerPoint, getInnerLines, getRowPosition, type Grid, moveCorner } from './grid'

const grid: Grid = { left: 0.2, top: 0.1, right: 0.8, bottom: 0.9, cols: 6 }

describe('moveCorner', () => {
  it('moves only the two edges that meet at the corner', () => {
    expect(moveCorner(grid, 'topLeft', { x: 0.3, y: 0.2 })).toEqual({ ...grid, left: 0.3, top: 0.2 })
    expect(moveCorner(grid, 'topRight', { x: 0.7, y: 0.2 })).toEqual({ ...grid, right: 0.7, top: 0.2 })
    expect(moveCorner(grid, 'bottomLeft', { x: 0.3, y: 0.7 })).toEqual({ ...grid, left: 0.3, bottom: 0.7 })
    expect(moveCorner(grid, 'bottomRight', { x: 0.7, y: 0.7 })).toEqual({ ...grid, right: 0.7, bottom: 0.7 })
  })

  it('stops at the edge of the image', () => {
    expect(moveCorner(grid, 'topLeft', { x: -1, y: -1 })).toEqual({ ...grid, left: 0, top: 0 })
    expect(moveCorner(grid, 'bottomRight', { x: 2, y: 2 })).toEqual({ ...grid, right: 1, bottom: 1 })
  })

  it('does not let a corner cross the opposite one', () => {
    const movedGrid = moveCorner(grid, 'topLeft', { x: 1, y: 1 })
    expect(movedGrid.left).toBeLessThan(movedGrid.right)
    expect(movedGrid.top).toBeLessThan(movedGrid.bottom)
  })
})

describe('getCornerPoint', () => {
  it('returns the edges that meet at the corner', () => {
    expect(getCornerPoint(grid, 'topLeft')).toEqual({ x: 0.2, y: 0.1 })
    expect(getCornerPoint(grid, 'bottomRight')).toEqual({ x: 0.8, y: 0.9 })
  })
})

describe('getInnerLines', () => {
  it('returns one line fewer than the number of squares', () => {
    expect(getInnerLines(0, 1, 4)).toEqual([0.25, 0.5, 0.75])
  })

  it('returns no lines for a single square', () => {
    expect(getInnerLines(0, 1, 1)).toEqual([])
  })
})

describe('getRowPosition', () => {
  it('puts row 1 at the bottom of the grid', () => {
    const position = getRowPosition(grid, 8, 1)
    expect(position.top).toBeCloseTo(0.8)
    expect(position.height).toBeCloseTo(0.1)
  })

  it('puts the last row at the top of the grid', () => {
    expect(getRowPosition(grid, 8, 8).top).toBeCloseTo(0.1)
  })
})
