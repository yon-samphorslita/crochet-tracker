import type { ChainGap } from '../lib/filetPattern'
import type { Grid } from '../lib/grid'
import { getNextStep, getPreviousStep } from '../lib/progress'
import type { Ring } from '../lib/ring'
import { type RowNotes, setRowNote } from '../lib/rowNotes'
import { db, type Mode, type Project } from './db'

interface NewProject {
  name: string
  mode: Mode
  photo: Blob
}

/** Saves a new project with its photo and returns the new project id. */
export async function createProject({ name, mode, photo }: NewProject): Promise<string> {
  const now = Date.now()

  const project: Project = {
    id: crypto.randomUUID(),
    name,
    mode,
    notes: '',
    // Right-handed crocheters usually read row 1 from the right.
    startSide: 'right',
    total: 0,
    copies: 1,
    step: 0,
    squareCount: 0,
    createdAt: now,
    updatedAt: now,
  }

  // One transaction, so we never keep a project without its photo.
  await db.transaction('rw', db.projects, db.images, async () => {
    await db.projects.add(project)
    await db.images.add({ projectId: project.id, blob: photo })
  })

  return project.id
}

interface GridSetup {
  grid: Grid
  chainGap: ChainGap
  total: number
  startSide: Project['startSide']
  copies: number | null
  notes: string
  rowNotes: RowNotes
}

interface RingSetup {
  ring: Ring
  total: number
  copies: number | null
  notes: string
  rowNotes: RowNotes
}

/** Saves the lined-up grid of a filet chart. */
export function saveGridSetup(projectId: string, setup: GridSetup): Promise<void> {
  return saveSetup(projectId, setup)
}

/** Saves the center and round sizes of a lace chart. */
export function saveRingSetup(projectId: string, setup: RingSetup): Promise<void> {
  return saveSetup(projectId, setup)
}

/** Progress is not touched, so a chart can be fixed halfway through. */
async function saveSetup(projectId: string, setup: GridSetup | RingSetup): Promise<void> {
  const updatedCount = await db.projects.update(projectId, { ...setup, updatedAt: Date.now() })

  // Dexie doesn't throw when the project is missing, for example deleted in another tab.
  if (updatedCount === 0) {
    throw new Error(`Project ${projectId} was not found`)
  }
}

/** Marks the current row or round as done. */
export function completeRow(projectId: string): Promise<void> {
  return changeProject(projectId, (project) => ({ step: getNextStep(project), squareCount: 0 }))
}

/** Goes back one row or round. */
export function undoRow(projectId: string): Promise<void> {
  return changeProject(projectId, (project) => ({ step: getPreviousStep(project.step), squareCount: 0 }))
}

/**
 * Changes the squares done in the current row. It takes a function, so quick
 * taps each build on the last saved count instead of the one on screen.
 */
export function saveSquareCount(
  projectId: string,
  getNewCount: (currentCount: number) => number,
): Promise<void> {
  return changeProject(projectId, (project) => {
    const maxSquares = project.grid?.cols ?? 0
    const newCount = getNewCount(project.squareCount)

    return { squareCount: Math.min(Math.max(newCount, 0), maxSquares) }
  })
}

/** Saves the note of one row or round. A blank note removes it. */
export function saveRowNote(projectId: string, row: number, note: string): Promise<void> {
  return changeProject(projectId, (project) => ({
    rowNotes: setRowNote(project.rowNotes ?? {}, row, note),
  }))
}

/**
 * Reads and saves in one transaction. Without it, two quick taps could both
 * read the same step and one of them would be lost.
 */
function changeProject(
  projectId: string,
  getChanges: (project: Project) => Partial<Pick<Project, 'step' | 'squareCount' | 'rowNotes'>>,
): Promise<void> {
  return db.transaction('rw', db.projects, async () => {
    const project = await db.projects.get(projectId)
    if (!project) {
      throw new Error(`Project ${projectId} was not found`)
    }

    await db.projects.update(projectId, { ...getChanges(project), updatedAt: Date.now() })
  })
}

/** Deletes a project and its photo. */
export async function deleteProject(projectId: string): Promise<void> {
  // One transaction, so we never leave a photo behind without its project.
  await db.transaction('rw', db.projects, db.images, async () => {
    await db.projects.delete(projectId)
    await db.images.delete(projectId)
  })
}

/** Returns all projects, most recently used first. */
export function listProjects(): Promise<Project[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray()
}

/** Returns null (not undefined) when missing, because useLiveQuery uses undefined for "loading". */
export async function getProject(projectId: string): Promise<Project | null> {
  const project = await db.projects.get(projectId)
  return project ?? null
}
