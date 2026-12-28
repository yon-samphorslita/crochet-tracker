import type { SquareGroup } from './chartReader'

/**
 * How many chains (and skipped stitches) an empty square has between its dc.
 * A filled square has dc in their place. All terms are US crochet terms.
 */
export type ChainGap = 1 | 2

export const DEFAULT_CHAIN_GAP: ChainGap = 2

// The first dc of every row is replaced by this many chains.
export const FIRST_DC_CHAINS = 3

export interface Foundation {
  chainCount: number
  // Which chain, counted from the hook, gets the first real dc.
  firstDcChain: number
}

/** Neighboring squares share a dc, so each square adds one dc plus its gap. */
export function getStitchesPerSquare(chainGap: ChainGap): number {
  return chainGap + 1
}

/** The stitches in a full row, with one extra dc to close the last square. */
export function getRowStitchCount(squares: number, chainGap: ChainGap): number {
  return squares * getStitchesPerSquare(chainGap) + 1
}

/** Works out the starting chain. It depends on the first square worked in row 1. */
export function getFoundation(squares: number, chainGap: ChainGap, isFirstSquareFilled: boolean): Foundation {
  const squareStitches = squares * getStitchesPerSquare(chainGap)

  if (isFirstSquareFilled) {
    // The skipped chains stand in for the first dc.
    return {
      chainCount: squareStitches + FIRST_DC_CHAINS,
      firstDcChain: FIRST_DC_CHAINS + 1,
    }
  }

  // The skipped chains also cover the gap above the square and the one below it.
  return {
    chainCount: squareStitches + FIRST_DC_CHAINS + chainGap,
    firstDcChain: FIRST_DC_CHAINS + chainGap * 2 + 1,
  }
}

/** Describes the stitches of a group. The dc before it belongs to the group before. */
export function getGroupStitches(group: SquareGroup, chainGap: ChainGap): string {
  if (group.isFilled) {
    return `${group.count * getStitchesPerSquare(chainGap)} dc`
  }

  const emptySquare = `ch ${chainGap}, sk ${chainGap}, dc`

  if (group.count === 1) {
    return emptySquare
  }

  return `(${emptySquare}) × ${group.count}`
}
