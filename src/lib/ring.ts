import { pickOutlines, type RoundSearch } from './roundFinder'

/**
 * Rounds on a lace chart, all around one center.
 * Every value is a fraction of the image WIDTH, also cy, so circles stay round.
 */
export interface Ring {
  cx: number
  cy: number
  // The outer edge of each round. Round 1 is the first one.
  radii: number[]
  // The real shape of each round, when the app found it in the photo: one distance
  // per degree around the center. Without outlines, the rounds are circles.
  outlines?: number[][]
}

export const DEFAULT_ROUNDS = 10

const DEGREES_IN_CIRCLE = 360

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

/** Builds the rounds that were found in the photo. */
export function createFoundRing(search: RoundSearch, roundCount: number): Ring {
  const outlines = pickOutlines(search, roundCount)

  return {
    cx: search.cx,
    cy: search.cy,
    radii: outlines.map(getAverageDistance),
    outlines,
  }
}

function getAverageDistance(outline: number[]): number {
  const total = outline.reduce((sum, distance) => sum + distance, 0)
  return total / outline.length
}

/** Drops the found shapes, so the rounds can be changed by hand as circles. */
export function toCircles({ cx, cy, radii }: Ring): Ring {
  return { cx, cy, radii }
}

/** Describes the edge of a round as an SVG path. Round 0 is the center, so it has no path. */
export function getRoundPath(ring: Ring, round: number): string {
  if (round === 0) {
    return ''
  }

  const outline = ring.outlines?.[round - 1]
  const points: string[] = []

  for (let degree = 0; degree < DEGREES_IN_CIRCLE; degree++) {
    const distance = outline ? outline[degree] : ring.radii[round - 1]
    const angle = (degree * Math.PI) / 180
    const x = ring.cx + distance * Math.cos(angle)
    const y = ring.cy + distance * Math.sin(angle)
    points.push(`${x.toFixed(4)},${y.toFixed(4)}`)
  }

  return `M${points.join('L')}Z`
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
