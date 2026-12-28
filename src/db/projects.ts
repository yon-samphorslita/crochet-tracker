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

/** Returns all projects, most recently used first. */
export function listProjects(): Promise<Project[]> {
  return db.projects.orderBy('updatedAt').reverse().toArray()
}

/** Returns null (not undefined) when missing, because useLiveQuery uses undefined for "loading". */
export async function getProject(projectId: string): Promise<Project | null> {
  const project = await db.projects.get(projectId)
  return project ?? null
}
