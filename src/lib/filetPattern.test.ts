import { describe, expect, it } from 'vitest'
import { getFoundation, getGroupStitches, getRowStitchCount } from './filetPattern'

describe('getFoundation', () => {
  it('uses 3 stitches per square for ch 2, skip 2', () => {
    expect(getFoundation(23, 2, true)).toEqual({ chainCount: 72, firstDcChain: 4 })
    expect(getFoundation(23, 2, false)).toEqual({ chainCount: 74, firstDcChain: 8 })
  })

  it('uses 2 stitches per square for ch 1, skip 1', () => {
    expect(getFoundation(23, 1, true)).toEqual({ chainCount: 49, firstDcChain: 4 })
    expect(getFoundation(23, 1, false)).toEqual({ chainCount: 50, firstDcChain: 6 })
  })

  it.each([1, 2] as const)('leaves exactly enough chains for the row with a gap of %i', (chainGap) => {
    const squares = 10
    const rowStitches = getRowStitchCount(squares, chainGap)

    // Filled start: the skipped chains are 1 dc, and every other chain gets a stitch.
    const filled = getFoundation(squares, chainGap, true)
    const chainsWorkedAfterFilled = filled.chainCount - (filled.firstDcChain - 1)
    expect(1 + chainsWorkedAfterFilled).toBe(rowStitches)

    // Empty start: the skipped chains are 1 dc and the gap of the first square.
    const empty = getFoundation(squares, chainGap, false)
    const chainsWorkedAfterEmpty = empty.chainCount - (empty.firstDcChain - 1)
    expect(1 + chainGap + chainsWorkedAfterEmpty).toBe(rowStitches)
  })
})

describe('getGroupStitches', () => {
  it('counts the dc of filled squares', () => {
    expect(getGroupStitches({ isFilled: true, count: 4, endSquare: 4 }, 2)).toBe('12 dc')
    expect(getGroupStitches({ isFilled: true, count: 4, endSquare: 4 }, 1)).toBe('8 dc')
  })

  it('writes out empty squares', () => {
    expect(getGroupStitches({ isFilled: false, count: 1, endSquare: 1 }, 2)).toBe('ch 2, sk 2, dc')
    expect(getGroupStitches({ isFilled: false, count: 4, endSquare: 4 }, 1)).toBe('(ch 1, sk 1, dc) × 4')
  })
})
