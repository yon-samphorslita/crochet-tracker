import { describe, expect, it } from 'vitest'
import {
  createDefaultRing,
  getRoundPath,
  getEvenRadii,
  getInnerRadius,
  getRoundLimits,
  MAX_RADIUS,
  MIN_OUTER_RADIUS,
  moveCenter,
  scaleRadii,
  setRoundRadius,
} from './ring'

const radii = [0.1, 0.2, 0.4]

describe('createDefaultRing', () => {
  it('starts in the middle of the photo', () => {
    expect(createDefaultRing(1.5)).toMatchObject({ cx: 0.5, cy: 0.75 })
  })
})

describe('getEvenRadii', () => {
  it('spaces the rounds evenly up to the outer edge', () => {
    expect(getEvenRadii(4, 0.4)).toEqual([0.1, 0.2, 0.30000000000000004, 0.4])
  })
})

describe('scaleRadii', () => {
  it('keeps the proportions between rounds', () => {
    expect(scaleRadii(radii, 0.8)).toEqual([0.2, 0.4, 0.8])
  })

  it('stays inside the size limits', () => {
    expect(scaleRadii([0.5], 9)).toEqual([MAX_RADIUS])
    expect(scaleRadii([0.5], 0)).toEqual([MIN_OUTER_RADIUS])
  })
})

describe('setRoundRadius', () => {
  it('changes only the chosen round', () => {
    expect(setRoundRadius(radii, 2, 0.3)).toEqual([0.1, 0.3, 0.4])
    expect(radii).toEqual([0.1, 0.2, 0.4])
  })

  it('stops at the rounds beside it', () => {
    expect(setRoundRadius(radii, 2, 0.05)).toEqual([0.1, 0.1, 0.4])
    expect(setRoundRadius(radii, 2, 0.9)).toEqual([0.1, 0.4, 0.4])
  })
})

describe('getRoundLimits', () => {
  it('lets round 1 shrink to the center and the last round grow', () => {
    expect(getRoundLimits(radii, 1)).toEqual({ min: 0, max: 0.2 })
    expect(getRoundLimits(radii, 3)).toEqual({ min: 0.2, max: MAX_RADIUS })
  })
})

describe('getRoundPath', () => {
  const ring = { cx: 0.5, cy: 0.5, radii: [0.1, 0.2] }

  it('has no path for the center', () => {
    expect(getRoundPath(ring, 0)).toBe('')
  })

  it('draws a circle when there is no outline', () => {
    expect(getRoundPath(ring, 1)).toMatch(/^M0.6000,0.5000L/)
  })

  it('follows the outline when there is one', () => {
    const outlines = [new Array(360).fill(0.1), new Array(360).fill(0.3)]
    expect(getRoundPath({ ...ring, outlines }, 2)).toMatch(/^M0.8000,0.5000L/)
  })
})

describe('getInnerRadius', () => {
  it('is the center for round 1 and the previous round after that', () => {
    expect(getInnerRadius(radii, 1)).toBe(0)
    expect(getInnerRadius(radii, 3)).toBe(0.2)
  })
})

describe('moveCenter', () => {
  it('keeps the center on the photo', () => {
    const ring = { cx: 0.5, cy: 0.5, radii }
    expect(moveCenter(ring, 2, 2, 1.5)).toEqual({ cx: 1, cy: 1.5, radii })
    expect(moveCenter(ring, -1, -1, 1.5)).toEqual({ cx: 0, cy: 0, radii })
  })
})
