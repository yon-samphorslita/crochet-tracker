import { type BackupItem, BackupError, createBackupText, readBackupText } from '../lib/backupFile'
import { db } from './db'

const MAX_BACKUP_SIZE_MB = 300
const BYTES_PER_MB = 1024 * 1024

export interface RestoreResult {
  restoredCount: number
  // Projects already on this phone with the same or newer progress.
  skippedCount: number
}

/** Puts every project and photo into one file. */
export async function createBackup(): Promise<Blob> {
  const items: BackupItem[] = []

  // One transaction, so a project can't change between reading it and its photo.
  await db.transaction('r', db.projects, db.images, async () => {
    const projects = await db.projects.toArray()

    for (const project of projects) {
      const image = await db.images.get(project.id)
      if (image) {
        items.push({ project, image })
      }
    }
  })

  return new Blob([await createBackupText(items)], { type: 'application/json' })
}

/** Adds the projects from a backup. Newer progress on this phone is never replaced. */
export async function restoreBackup(file: File): Promise<RestoreResult> {
  if (file.size > MAX_BACKUP_SIZE_MB * BYTES_PER_MB) {
    throw new BackupError(`That file is over ${MAX_BACKUP_SIZE_MB} MB, which is too big to restore.`)
  }

  // Read the whole file first, so a damaged one changes nothing.
  const items = readBackupText(await file.text())
  let restoredCount = 0

  await db.transaction('rw', db.projects, db.images, async () => {
    for (const { project, image } of items) {
      const currentProject = await db.projects.get(project.id)
      if (currentProject && currentProject.updatedAt >= project.updatedAt) {
        continue
      }

      await db.projects.put(project)
      await db.images.put(image)
      restoredCount++
    }
  })

  return { restoredCount, skippedCount: items.length - restoredCount }
}
