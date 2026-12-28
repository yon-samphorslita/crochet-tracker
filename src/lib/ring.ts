/**
 * Rounds on a lace chart, drawn as circles around one center.
 * Every value is a fraction of the image WIDTH, also cy, so circles stay round.
 */
export interface Ring {
  cx: number
  cy: number
  // The outer edge of each round. Round 1 is the first one.
  radii: number[]
}

export const DEFAULT_ROUNDS = 10

// Also used as the slider limits. A radius of 1 fits a half or quarter chart
// whose center is at the side of the photo.
export const MIN_OUTER_RADIUS = 0.05
export const MAX_RADIUS = 1

const DEFAULT_OUTER_RADIUS = 0.4
const IMAGE_CENTER = 0.5

/** heightRatio is the image height divided by its width. */
export function createDefaultRing(heightRatio: number): Ring {
  return {
    cx: IMAGE_CENTER,
    cy: heightRatio * IMAGE_CENTER,
    radii: getEvenRadii(DEFAULT_ROUNDS, DEFAULT_OUTER_RADIUS),
  }
}

/** Spaces the rounds evenly between the center and the outer edge. */
export function getEvenRadii(roundCount: number, outerRadius: number): number[] {
  const radii: number[] = []

  for (let round = 1; round <= roundCount; round++) {
    radii.push((outerRadius * round) / roundCount)
  }

  return radii
}

export function getOuterRadius(radii: number[]): number {
  return radii[radii.length - 1]
}

/** Resizes all rounds together, so sizes that were set by hand keep their proportions. */
export function scaleRadii(radii: number[], newOuterRadius: number): number[] {
  const outerRadius = clamp(newOuterRadius, MIN_OUTER_RADIUS, MAX_RADIUS)
  const scale = outerRadius / getOuterRadius(radii)

  return radii.map((radius) => radius * scale)
}

/** Resizes one round. It can't pass the round inside it or the round outside it. */
export function setRoundRadius(radii: number[], round: number, newRadius: number): number[] {
  const limits = getRoundLimits(radii, round)
  const newRadii = [...radii]
  newRadii[round - 1] = clamp(newRadius, limits.min, limits.max)

  return newRadii
}

export function getRoundLimits(radii: number[], round: number) {
  const isLastRound = round === radii.length

  return {
    min: getInnerRadius(radii, round),
    max: isLastRound ? MAX_RADIUS : radii[round],
  }
}

/** Where a round begins: the edge of the round before it, or the center for round 1. */
export function getInnerRadius(radii: number[], round: number): number {
  if (round === 1) {
    return 0
  }

  return radii[round - 2]
}

/** Moves the center but keeps it on the photo. */
export function moveCenter(ring: Ring, cx: number, cy: number, heightRatio: number): Ring {
  return {
    ...ring,
    cx: clamp(cx, 0, 1),
    cy: clamp(cy, 0, heightRatio),
  }
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
