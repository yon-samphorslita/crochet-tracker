import type { GrayImage } from './chartReader'

/**
 * Finds the rounds of a lace chart in a photo.
 *
 * The chart is "unrolled" around its center, like peeling a label off a jar.
 * Rounds then become wavy lines that run from left to right, one above the
 * other, and each line can be followed through the darkest ink.
 */
export interface RoundSearch {
  // The center, as fractions of the image width.
  cx: number
  cy: number
  // The edge of the whole chart.
  outerOutline: number[]
  // Possible rounds inside it, clearest first.
  innerOutlines: { outline: number[]; clarity: number }[]
}

/** Ink per unrolled position, from 0 (paper) to 1 (black). One list per distance from the center. */
type UnrolledInk = Float32Array[]

interface Center {
  x: number
  y: number
}

/** Every outline has this many distances, one for each degree around the center. */
export const OUTLINE_POINTS = 360

const DISTANCE_STEPS = 200
// The search needs about this size: big enough for stitches, small enough to be quick.
export const SEARCH_PHOTO_SIDE_PX = 600
export const MAX_FOUND_ROUNDS = 30
// Lines fainter than this are mostly stitches or noise, not the top of a round.
const MIN_CLARITY = 0.3

// Paper brightness is measured per tile, because photos often have shadows.
const TILES_PER_SIDE = 10
const PAPER_BRIGHTNESS_RANK = 0.8
const MIN_INK_CONTRAST = 40
// A photo row this full of ink is a black border, not a chart.
const BORDER_INK_SHARE = 0.7
const INK_LIMIT = 0.4

// Drawings and page numbers beside the chart are left out by keeping only the
// largest group of connected cells, plus everything inside its box.
const CELLS_PER_SIDE = 80
const INNER_SHARE = 0.65

const MIN_REPEATS = 3
const MAX_REPEATS = 24
// How alike the petals must be before they are averaged together.
const MIN_LIKENESS = 0.6
const LIKENESS_MARGIN = 0.08

// Following a line: bigger jumps cost more, so the line stays smooth.
const MAX_JUMP = 5
const JUMP_COST = 0.05
const CENTER_JUMP_COST = 1.5
const MIN_LINE_SPACING = 9
const FIRST_DISTANCE = 14
const OUTER_DIP_REACH = 10

export function searchRounds(image: GrayImage): RoundSearch | null {
  const ink = keepLargestDrawing(removeBorders(measureInk(image), image), image)
  const bounds = findInkBounds(ink, image)
  if (!bounds) {
    return null
  }

  const boxCenter = { x: (bounds.left + bounds.right) / 2, y: (bounds.top + bounds.bottom) / 2 }
  const { center, repeats } = findCenter(softenInk(ink, image), image, boxCenter)
  const maxDistance = getFarthestInk(ink, image, center) * 1.03

  const unrolled = unroll(ink, image, center, maxDistance)
  const outerLine = findOuterLine(unrolled)
  const innerLines = findInnerLines(blur(averageRepeats(unrolled, repeats)), outerLine)

  // Turns steps from the center into fractions of the image width.
  const stepSize = maxDistance / DISTANCE_STEPS / image.width
  const toOutline = (line: number[]) => line.map((distance) => roundNumber(distance * stepSize))

  return {
    cx: center.x / image.width,
    cy: center.y / image.width,
    outerOutline: toOutline(outerLine),
    innerOutlines: innerLines.map(({ line, clarity }) => ({ outline: toOutline(line), clarity })),
  }
}

/** Counts the rounds that are clear enough to trust. */
export function getSuggestedCount(search: RoundSearch): number {
  const clearLines = search.innerOutlines.filter(({ clarity }) => clarity >= MIN_CLARITY)
  return clearLines.length + 1
}

/** Picks the clearest lines for the wanted number of rounds, sorted from the center outward. */
export function pickOutlines(search: RoundSearch, roundCount: number): number[][] {
  const clearestLines = search.innerOutlines.slice(0, roundCount - 1).map(({ outline }) => outline)
  const outlines = [...clearestLines, search.outerOutline]
  outlines.sort((a, b) => getAverage(a) - getAverage(b))

  // When the photo shows fewer lines, split the widest gaps.
  while (outlines.length < roundCount) {
    addLineInWidestGap(outlines)
  }

  return outlines
}

function addLineInWidestGap(outlines: number[][]) {
  const centerPoint = new Array<number>(OUTLINE_POINTS).fill(0)
  let widestGap = -1
  let widestIndex = 0

  outlines.forEach((outline, index) => {
    const inner = outlines[index - 1] ?? centerPoint
    const gap = getAverage(outline) - getAverage(inner)
    if (gap > widestGap) {
      widestGap = gap
      widestIndex = index
    }
  })

  const inner = outlines[widestIndex - 1] ?? centerPoint
  const middle = outlines[widestIndex].map((distance, degree) => (distance + inner[degree]) / 2)
  outlines.splice(widestIndex, 0, middle)
}

// --- Finding the ink -------------------------------------------------------

function measureInk({ width, height, pixels }: GrayImage): Float32Array {
  const ink = new Float32Array(width * height)
  const tileWidth = Math.ceil(width / TILES_PER_SIDE)
  const tileHeight = Math.ceil(height / TILES_PER_SIDE)

  for (let tileTop = 0; tileTop < height; tileTop += tileHeight) {
    for (let tileLeft = 0; tileLeft < width; tileLeft += tileWidth) {
      const indexes: number[] = []

      for (let y = tileTop; y < Math.min(height, tileTop + tileHeight); y++) {
        for (let x = tileLeft; x < Math.min(width, tileLeft + tileWidth); x++) {
          indexes.push(y * width + x)
        }
      }

      const sorted = indexes.map((index) => pixels[index]).sort((a, b) => a - b)
      const paper = sorted[Math.floor(sorted.length * PAPER_BRIGHTNESS_RANK)]
      const contrast = Math.max(MIN_INK_CONTRAST, paper * 0.5)

      for (const index of indexes) {
        // The first part of the difference is ignored, because paper is never even.
        const darkness = (paper - pixels[index]) / contrast - 0.2
        ink[index] = clamp(darkness, 0, 1)
      }
    }
  }

  return ink
}

function removeBorders(ink: Float32Array, { width, height }: GrayImage): Float32Array {
  const cleanInk = Float32Array.from(ink)

  for (let y = 0; y < height; y++) {
    if (getAverage(ink.subarray(y * width, (y + 1) * width)) > BORDER_INK_SHARE) {
      cleanInk.fill(0, y * width, (y + 1) * width)
    }
  }

  for (let x = 0; x < width; x++) {
    let total = 0
    for (let y = 0; y < height; y++) {
      total += ink[y * width + x]
    }

    if (total / height > BORDER_INK_SHARE) {
      for (let y = 0; y < height; y++) {
        cleanInk[y * width + x] = 0
      }
    }
  }

  return cleanInk
}

/** Splits the photo into cells and keeps the largest group of cells that touch. */
function keepLargestDrawing(ink: Float32Array, { width, height }: GrayImage): Float32Array {
  const cellSize = Math.max(1, Math.max(width, height) / CELLS_PER_SIDE)
  const getCell = (x: number, y: number) =>
    Math.floor(y / cellSize) * CELLS_PER_SIDE + Math.floor(x / cellSize)

  const hasInk = new Uint8Array(CELLS_PER_SIDE * CELLS_PER_SIDE)
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (ink[y * width + x] > INK_LIMIT) {
        hasInk[getCell(x, y)] = 1
      }
    }
  }

  // The middle of a chart is often not connected to the rest, so the whole box is kept.
  // Corners of the box can hold small pictures, so only cells near the middle are added.
  const largestGroup = findLargestGroup(hasInk)
  const cellXs = [...largestGroup].map((cell) => cell % CELLS_PER_SIDE)
  const cellYs = [...largestGroup].map((cell) => Math.floor(cell / CELLS_PER_SIDE))
  const middleX = (Math.min(...cellXs) + Math.max(...cellXs)) / 2
  const middleY = (Math.min(...cellYs) + Math.max(...cellYs)) / 2
  const innerReachX = ((Math.max(...cellXs) - Math.min(...cellXs)) / 2) * INNER_SHARE
  const innerReachY = ((Math.max(...cellYs) - Math.min(...cellYs)) / 2) * INNER_SHARE

  return ink.map((value, index) => {
    const cell = getCell(index % width, Math.floor(index / width))
    const distanceX = Math.abs((cell % CELLS_PER_SIDE) - middleX)
    const distanceY = Math.abs(Math.floor(cell / CELLS_PER_SIDE) - middleY)
    const isInside = distanceX <= innerReachX && distanceY <= innerReachY

    return isInside || largestGroup.has(cell) ? value : 0
  })
}

function findLargestGroup(hasInk: Uint8Array): Set<number> {
  const visited = new Set<number>()
  let largestGroup = new Set<number>()

  hasInk.forEach((value, startCell) => {
    if (value === 0 || visited.has(startCell)) {
      return
    }

    const group = new Set([startCell])
    visited.add(startCell)

    // New cells are added while looping, so this walks through the whole group.
    for (const cell of group) {
      for (const neighbor of getNearbyCells(cell)) {
        if (hasInk[neighbor] === 1 && !visited.has(neighbor)) {
          visited.add(neighbor)
          group.add(neighbor)
        }
      }
    }

    if (group.size > largestGroup.size) {
      largestGroup = group
    }
  })

  return largestGroup
}

/** Cells up to 2 away also count as touching, because drawn stitches have small gaps. */
function getNearbyCells(cell: number): number[] {
  const reach = 2
  const cellX = cell % CELLS_PER_SIDE
  const cellY = Math.floor(cell / CELLS_PER_SIDE)
  const nearbyCells: number[] = []

  for (let y = Math.max(0, cellY - reach); y <= Math.min(CELLS_PER_SIDE - 1, cellY + reach); y++) {
    for (let x = Math.max(0, cellX - reach); x <= Math.min(CELLS_PER_SIDE - 1, cellX + reach); x++) {
      nearbyCells.push(y * CELLS_PER_SIDE + x)
    }
  }

  return nearbyCells
}

function findInkBounds(ink: Float32Array, { width }: GrayImage) {
  const bounds = { left: Infinity, right: -Infinity, top: Infinity, bottom: -Infinity }

  ink.forEach((value, index) => {
    if (value > INK_LIMIT) {
      const x = index % width
      const y = Math.floor(index / width)
      bounds.left = Math.min(bounds.left, x)
      bounds.right = Math.max(bounds.right, x)
      bounds.top = Math.min(bounds.top, y)
      bounds.bottom = Math.max(bounds.bottom, y)
    }
  })

  // An empty photo has no ink at all.
  return bounds.right > bounds.left && bounds.bottom > bounds.top ? bounds : null
}

function getFarthestInk(ink: Float32Array, { width }: GrayImage, center: Center): number {
  let farthest = 1

  ink.forEach((value, index) => {
    if (value > INK_LIMIT) {
      const x = index % width
      const y = Math.floor(index / width)
      farthest = Math.max(farthest, Math.hypot(x - center.x, y - center.y))
    }
  })

  return farthest
}

/** Blurs the photo a little, so petals still match when they are drawn slightly differently. */
function softenInk(ink: Float32Array, { width, height }: GrayImage): Float32Array {
  const softInk = new Float32Array(ink.length)
  const reach = 3
  const pixelCount = (reach * 2 + 1) ** 2

  for (let y = reach; y < height - reach; y++) {
    for (let x = reach; x < width - reach; x++) {
      let total = 0
      for (let moveY = -reach; moveY <= reach; moveY++) {
        for (let moveX = -reach; moveX <= reach; moveX++) {
          total += ink[(y + moveY) * width + x + moveX]
        }
      }
      softInk[y * width + x] = total / pixelCount
    }
  }

  return softInk
}

// --- Center and repeats ----------------------------------------------------

/**
 * Most lace charts repeat the same petal around the center. The right center
 * is the one where the petals look most alike.
 */
function findCenter(ink: Float32Array, image: GrayImage, boxCenter: Center) {
  const maxDistance = Math.min(image.width, image.height) / 2
  let center = boxCenter
  let bestLikeness = 0
  let repeats = 1

  // A wide search with big steps first, then a small one around the best spot.
  for (const stepShare of [0.02, 0.007]) {
    const searchCenter = center
    const step = maxDistance * stepShare

    for (let moveY = -3; moveY <= 3; moveY++) {
      for (let moveX = -3; moveX <= 3; moveX++) {
        const triedCenter = { x: searchCenter.x + moveX * step, y: searchCenter.y + moveY * step }
        const result = findRepeats(unroll(ink, image, triedCenter, maxDistance))

        if (result.likeness > bestLikeness) {
          bestLikeness = result.likeness
          repeats = result.repeats
          center = triedCenter
        }
      }
    }
  }

  if (bestLikeness < MIN_LIKENESS) {
    return { center: boxCenter, repeats: 1 }
  }

  return { center, repeats }
}

function findRepeats(unrolled: UnrolledInk) {
  const likenesses: number[] = []

  for (let repeats = MIN_REPEATS; repeats <= MAX_REPEATS; repeats++) {
    likenesses.push(getLikeness(unrolled, Math.round(OUTLINE_POINTS / repeats)))
  }

  const likeness = Math.max(...likenesses)
  // Six petals also look alike in groups of three, so the highest number wins.
  const lastGoodIndex = likenesses.findLastIndex((value) => value >= likeness - LIKENESS_MARGIN)

  return { likeness, repeats: MIN_REPEATS + lastGoodIndex }
}

/** Compares the chart with itself after a turn. 1 means exactly the same. */
function getLikeness(unrolled: UnrolledInk, turnDegrees: number): number {
  let sameInk = 0
  let allInk = 0

  // Some of the distances are enough here, and it keeps the search quick on phones.
  for (let distance = FIRST_DISTANCE; distance < DISTANCE_STEPS; distance += 4) {
    const line = unrolled[distance]
    for (let degree = 0; degree < OUTLINE_POINTS; degree++) {
      sameInk += line[degree] * line[(degree + turnDegrees) % OUTLINE_POINTS]
      allInk += line[degree] * line[degree]
    }
  }

  return allInk === 0 ? 0 : sameInk / allInk
}

/** Averaging the petals makes the rounds clearer and fades numbers and stains. */
function averageRepeats(unrolled: UnrolledInk, repeats: number): UnrolledInk {
  return unrolled.map((line) =>
    line.map((_, degree) => {
      let total = 0
      for (let repeat = 0; repeat < repeats; repeat++) {
        const turn = Math.round((repeat * OUTLINE_POINTS) / repeats)
        total += line[(degree + turn) % OUTLINE_POINTS]
      }
      return total / repeats
    }),
  )
}

// --- Unrolling -------------------------------------------------------------

function unroll(ink: Float32Array, image: GrayImage, center: Center, maxDistance: number): UnrolledInk {
  const unrolled: UnrolledInk = []

  for (let distance = 0; distance < DISTANCE_STEPS; distance++) {
    const line = new Float32Array(OUTLINE_POINTS)
    const radius = (distance * maxDistance) / DISTANCE_STEPS

    for (let degree = 0; degree < OUTLINE_POINTS; degree++) {
      const angle = (degree * Math.PI) / 180
      const x = Math.round(center.x + radius * Math.cos(angle))
      const y = Math.round(center.y + radius * Math.sin(angle))

      if (x >= 0 && y >= 0 && x < image.width && y < image.height) {
        line[degree] = ink[y * image.width + x]
      }
    }

    unrolled.push(line)
  }

  return unrolled
}

/** Fills the hollow middle of chain stitches, so a chain looks like one line. */
function blur(unrolled: UnrolledInk): UnrolledInk {
  const reach = 2

  return unrolled.map((line, distance) =>
    line.map((_, degree) => {
      let total = 0
      let count = 0

      for (let moveOut = -reach; moveOut <= reach; moveOut++) {
        const nearbyLine = unrolled[distance + moveOut]
        if (!nearbyLine) {
          continue
        }

        for (let turn = -reach; turn <= reach; turn++) {
          total += nearbyLine[(degree + turn + OUTLINE_POINTS) % OUTLINE_POINTS]
          count++
        }
      }

      return total / count
    }),
  )
}

// --- Following the rounds --------------------------------------------------

/** The last round is simply the farthest ink in every direction. */
function findOuterLine(unrolled: UnrolledInk): number[] {
  const farthest: number[] = []

  for (let degree = 0; degree < OUTLINE_POINTS; degree++) {
    const distance = unrolled.findLastIndex((line) => line[degree] > INK_LIMIT)
    farthest.push(Math.max(FIRST_DISTANCE, distance))
  }

  // Gaps between stitches would let the line fall inward, so take the farthest nearby ink.
  const reach = 4
  const filled = farthest.map((_, degree) => Math.max(...getNearbyDegrees(farthest, degree, reach)))
  return smooth(filled)
}

function findInnerLines(unrolled: UnrolledInk, outerLine: number[]) {
  const strongestInk = Math.max(...unrolled.map((line) => Math.max(...line)))
  const isTaken = unrolled.map(() => new Uint8Array(OUTLINE_POINTS))
  const lines: { line: number[]; clarity: number }[] = []

  // Nothing outside the chart can be a round. The lowest nearby edge is used, or the
  // dips of the last round would be found again as an extra round.
  outerLine.forEach((_, degree) => {
    const lowestEdge = Math.min(...getNearbyDegrees(outerLine, degree, OUTER_DIP_REACH))
    const firstTaken = Math.max(0, Math.floor(lowestEdge) - MIN_LINE_SPACING)
    for (let distance = firstTaken; distance < DISTANCE_STEPS; distance++) {
      isTaken[distance][degree] = 1
    }
  })

  while (lines.length < MAX_FOUND_ROUNDS - 1 && strongestInk > 0) {
    const line = followDarkestLine(unrolled, isTaken, strongestInk)
    if (!line) {
      break
    }

    const inkOnLine = line.map((distance, degree) => unrolled[distance][degree] / strongestInk)
    lines.push({ line: smooth(line), clarity: getAverage(inkOnLine) })
    takeSpaceAround(isTaken, line)
  }

  return lines.sort((a, b) => b.clarity - a.clarity)
}

function takeSpaceAround(isTaken: Uint8Array[], line: number[]) {
  line.forEach((lineDistance, degree) => {
    const first = Math.max(0, lineDistance - MIN_LINE_SPACING)
    const last = Math.min(DISTANCE_STEPS - 1, lineDistance + MIN_LINE_SPACING)
    for (let distance = first; distance <= last; distance++) {
      isTaken[distance][degree] = 1
    }
  })
}

/**
 * Finds the line around the chart that collects the most ink. For every degree
 * it stores the best score so far and where that line came from, then walks
 * back from the best end. Taken spots can't be used, so lines never cross.
 */
function followDarkestLine(
  unrolled: UnrolledInk,
  isTaken: Uint8Array[],
  strongestInk: number,
): number[] | null {
  // Going around twice makes the end of the line meet its start.
  const totalSteps = OUTLINE_POINTS * 2
  const cameFrom: Int16Array[] = []
  let scores = new Float64Array(DISTANCE_STEPS)

  for (let step = 0; step < totalSteps; step++) {
    const degree = step % OUTLINE_POINTS
    const newScores = new Float64Array(DISTANCE_STEPS).fill(-Infinity)
    const previousDistances = new Int16Array(DISTANCE_STEPS)

    for (let distance = FIRST_DISTANCE; distance < DISTANCE_STEPS; distance++) {
      if (isTaken[distance][degree] === 1) {
        continue
      }

      // Near the center one degree is a tiny step, so jumps must cost more there.
      const jumpCost = JUMP_COST + CENTER_JUMP_COST / distance
      const first = Math.max(FIRST_DISTANCE, distance - MAX_JUMP)
      const last = Math.min(DISTANCE_STEPS - 1, distance + MAX_JUMP)

      for (let previous = first; previous <= last; previous++) {
        const score = scores[previous] - jumpCost * Math.abs(distance - previous)
        if (score > newScores[distance]) {
          newScores[distance] = score
          previousDistances[distance] = previous
        }
      }

      newScores[distance] += unrolled[distance][degree] / strongestInk
    }

    scores = newScores
    cameFrom.push(previousDistances)
  }

  const bestScore = Math.max(...scores)
  if (bestScore === -Infinity) {
    return null
  }

  const line = new Array<number>(OUTLINE_POINTS)
  let distance = scores.indexOf(bestScore)

  for (let step = totalSteps - 1; step >= OUTLINE_POINTS; step--) {
    line[step % OUTLINE_POINTS] = distance
    distance = cameFrom[step][distance]
  }

  return line
}

function smooth(line: number[]): number[] {
  const reach = 2
  return line.map((_, degree) => getAverage(getNearbyDegrees(line, degree, reach)))
}

function getNearbyDegrees(line: number[], degree: number, reach: number): number[] {
  const nearby: number[] = []
  for (let turn = -reach; turn <= reach; turn++) {
    nearby.push(line[(degree + turn + OUTLINE_POINTS) % OUTLINE_POINTS])
  }
  return nearby
}

function getAverage(values: ArrayLike<number>): number {
  let total = 0
  for (let index = 0; index < values.length; index++) {
    total += values[index]
  }
  return total / values.length
}

/** Four decimals are far finer than a pixel, and keep saved projects small. */
function roundNumber(value: number): number {
  return Math.round(value * 10_000) / 10_000
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(Math.max(value, min), max)
}
