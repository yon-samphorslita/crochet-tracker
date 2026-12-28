import type { Project, ProjectImage } from '../db/db'
import type { Grid } from './grid'
import { MAX_COPIES, MAX_NAME_LENGTH, MAX_NOTES_LENGTH, MAX_ROUNDS, MAX_ROW_NOTE_LENGTH, MAX_SQUARES } from './limits'
import type { Ring } from './ring'
import { OUTLINE_POINTS } from './roundFinder'
import type { RowNotes } from './rowNotes'

const BACKUP_APP = 'crochet-tracker'
// Raise this when the file format changes, so old apps don't misread new files.
const BACKUP_VERSION = 1

// Photos are always saved as JPEG, see preparePhoto in image.ts.
const PHOTO_TYPE = 'image/jpeg'

// Project ids are used in links, so only real UUIDs are accepted.
const UUID_PATTERN = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i

// Distances are fractions of the photo width, and can be a bit over 1 on tall photos.
const MAX_SAVED_RADIUS = 2

export interface BackupItem {
  project: Project
  image: ProjectImage
}

/** An error whose message is safe and useful to show to the user. */
export class BackupError extends Error {}

/** Builds the text of a backup file. Photos are stored as base64, because JSON only holds text. */
export async function createBackupText(items: BackupItem[]): Promise<string> {
  const savedItems = []

  for (const { project, image } of items) {
    savedItems.push({ project, photo: await blobToBase64(image.blob) })
  }

  return JSON.stringify({ app: BACKUP_APP, version: BACKUP_VERSION, items: savedItems })
}

/**
 * Reads a backup file. The file could be damaged or edited, so every value is
 * checked. One bad project rejects the whole file, so a restore is never half done.
 */
export function readBackupText(text: string): BackupItem[] {
  const backup = parseJson(text)

  if (!isRecord(backup) || backup.app !== BACKUP_APP || !Array.isArray(backup.items)) {
    throw new BackupError('That isn’t a Crochet Tracker backup file.')
  }

  if (backup.version !== BACKUP_VERSION) {
    throw new BackupError('This backup was made by a different version of the app. Update the app and try again.')
  }

  return backup.items.map(readItem)
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text)
  } catch {
    throw new BackupError('That isn’t a Crochet Tracker backup file.')
  }
}

function readItem(item: unknown): BackupItem {
  if (!isRecord(item)) {
    throw createDamagedError()
  }

  const project = readProject(item.project)

  return {
    project,
    image: { projectId: project.id, blob: base64ToPhoto(item.photo) },
  }
}

/** Copies only the known fields, so nothing unexpected reaches the database. */
function readProject(value: unknown): Project {
  if (!isRecord(value)) {
    throw createDamagedError()
  }

  const { id, name, mode, notes, startSide, copies } = value

  if (typeof id !== 'string' || !UUID_PATTERN.test(id)) throw createDamagedError()
  if (typeof name !== 'string' || name.length > MAX_NAME_LENGTH) throw createDamagedError()
  if (mode !== 'filet' && mode !== 'lace') throw createDamagedError()
  if (typeof notes !== 'string' || notes.length > MAX_NOTES_LENGTH) throw createDamagedError()
  if (startSide !== 'left' && startSide !== 'right') throw createDamagedError()

  const project: Project = {
    id,
    name,
    mode,
    notes,
    startSide,
    total: readWholeNumber(value.total, 0, MAX_SQUARES),
    copies: copies === null ? null : readWholeNumber(copies, 1, MAX_COPIES),
    step: readWholeNumber(value.step, 0, Number.MAX_SAFE_INTEGER),
    squareCount: readWholeNumber(value.squareCount, 0, MAX_SQUARES),
    createdAt: readNumber(value.createdAt, 0, Number.MAX_SAFE_INTEGER),
    updatedAt: readNumber(value.updatedAt, 0, Number.MAX_SAFE_INTEGER),
  }

  // Older projects have no row notes.
  if (value.rowNotes !== undefined) {
    project.rowNotes = readRowNotes(value.rowNotes)
  }

  // Older projects have no chain gap.
  if (value.chainGap !== undefined) {
    if (value.chainGap !== 1 && value.chainGap !== 2) throw createDamagedError()
    project.chainGap = value.chainGap
  }

  // A total of 0 means the chart was not set up yet, so there is no grid or ring.
  if (project.total === 0) {
    return project
  }

  if (mode === 'filet') {
    project.grid = readGrid(value.grid)
  } else {
    project.ring = readRing(value.ring, project.total)
  }

  return project
}

function readRowNotes(value: unknown): RowNotes {
  if (!isRecord(value)) {
    throw createDamagedError()
  }

  const rowNotes: RowNotes = {}

  for (const [rowText, note] of Object.entries(value)) {
    const row = readWholeNumber(Number(rowText), 1, MAX_SQUARES)
    if (typeof note !== 'string' || note.length > MAX_ROW_NOTE_LENGTH) {
      throw createDamagedError()
    }
    rowNotes[row] = note
  }

  return rowNotes
}

function readGrid(value: unknown): Grid {
  if (!isRecord(value)) {
    throw createDamagedError()
  }

  const grid: Grid = {
    left: readNumber(value.left, 0, 1),
    top: readNumber(value.top, 0, 1),
    right: readNumber(value.right, 0, 1),
    bottom: readNumber(value.bottom, 0, 1),
    cols: readWholeNumber(value.cols, 1, MAX_SQUARES),
  }

  if (grid.left >= grid.right || grid.top >= grid.bottom) {
    throw createDamagedError()
  }

  return grid
}

function readRing(value: unknown, total: number): Ring {
  if (!isRecord(value) || !Array.isArray(value.radii)) {
    throw createDamagedError()
  }

  // Every round needs exactly one size, or tracking would fail on a missing one.
  if (value.radii.length !== total || total > MAX_ROUNDS) {
    throw createDamagedError()
  }

  const ring: Ring = {
    cx: readNumber(value.cx, 0, 1),
    // No upper limit of 1, because cy is a fraction of the width and photos can be tall.
    cy: readNumber(value.cy, 0, Number.MAX_SAFE_INTEGER),
    radii: value.radii.map((radius) => readNumber(radius, 0, MAX_SAVED_RADIUS)),
  }

  // Rounds that were set by hand have no outlines.
  if (value.outlines !== undefined) {
    ring.outlines = readOutlines(value.outlines, total)
  }

  return ring
}

function readOutlines(value: unknown, total: number): number[][] {
  if (!Array.isArray(value) || value.length !== total) {
    throw createDamagedError()
  }

  return value.map((outline) => {
    if (!Array.isArray(outline) || outline.length !== OUTLINE_POINTS) {
      throw createDamagedError()
    }

    return outline.map((distance) => readNumber(distance, 0, MAX_SAVED_RADIUS))
  })
}

function readNumber(value: unknown, min: number, max: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value) || value < min || value > max) {
    throw createDamagedError()
  }

  return value
}

function readWholeNumber(value: unknown, min: number, max: number): number {
  const number = readNumber(value, min, max)

  if (!Number.isInteger(number)) {
    throw createDamagedError()
  }

  return number
}

async function blobToBase64(blob: Blob): Promise<string> {
  const bytes = new Uint8Array(await blob.arrayBuffer())
  // Converted in chunks, because one call can't take millions of arguments.
  const chunkSize = 32768
  let binaryText = ''

  for (let start = 0; start < bytes.length; start += chunkSize) {
    binaryText += String.fromCharCode(...bytes.subarray(start, start + chunkSize))
  }

  return btoa(binaryText)
}

function base64ToPhoto(value: unknown): Blob {
  if (typeof value !== 'string' || value === '') {
    throw createDamagedError()
  }

  try {
    const bytes = Uint8Array.from(atob(value), (character) => character.charCodeAt(0))
    return new Blob([bytes], { type: PHOTO_TYPE })
  } catch {
    // atob throws when the text is not valid base64.
    throw createDamagedError()
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value)
}

function createDamagedError(): BackupError {
  return new BackupError('This backup file is damaged, so nothing was restored.')
}
