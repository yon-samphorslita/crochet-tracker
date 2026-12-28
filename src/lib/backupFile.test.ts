import { describe, expect, it } from 'vitest'
import type { Project } from '../db/db'
import { BackupError, type BackupItem, createBackupText, readBackupText } from './backupFile'

const filetProject: Project = {
  id: '3f0c1a52-8a0f-4b43-9a53-0d5f1c1f7a01',
  name: 'Heart scarf ♥',
  mode: 'filet',
  notes: 'Chain 3 and turn.\nRepeat.',
  grid: { left: 0.1, top: 0.1, right: 0.9, bottom: 0.9, cols: 15 },
  rowNotes: { 1: 'Chain 48', 12: 'Change color' },
  chainGap: 1,
  startSide: 'right',
  total: 19,
  copies: null,
  step: 23,
  squareCount: 4,
  createdAt: 1000,
  updatedAt: 2000,
}

const laceProject: Project = {
  ...filetProject,
  id: '3f0c1a52-8a0f-4b43-9a53-0d5f1c1f7a02',
  mode: 'lace',
  grid: undefined,
  ring: { cx: 0.5, cy: 1.2, radii: [0.1, 0.3] },
  total: 2,
  copies: 1,
}

// More than one 32768-byte chunk, with every possible byte value.
const photoBytes = Uint8Array.from({ length: 70000 }, (_, index) => index % 256)

function createItem(project: Project): BackupItem {
  const blob = new Blob([photoBytes], { type: 'image/jpeg' })
  return { project, image: { projectId: project.id, blob } }
}

/** Makes a valid backup, then changes the saved project before reading it. */
async function readWithChanges(project: Project, changes: Record<string, unknown>) {
  const backup = JSON.parse(await createBackupText([createItem(project)]))
  Object.assign(backup.items[0].project, changes)
  return readBackupText(JSON.stringify(backup))
}

describe('a backup file', () => {
  it('brings back projects and photos unchanged', async () => {
    const text = await createBackupText([createItem(filetProject), createItem(laceProject)])
    const items = readBackupText(text)

    expect(items.map((item) => item.project)).toEqual([filetProject, laceProject])
    expect(items[0].image.projectId).toBe(filetProject.id)
    expect(items[0].image.blob.type).toBe('image/jpeg')
    expect(new Uint8Array(await items[0].image.blob.arrayBuffer())).toEqual(photoBytes)
  })

  it('drops fields it does not know', async () => {
    const [item] = await readWithChanges(filetProject, { surprise: 'hello' })
    expect(item.project).not.toHaveProperty('surprise')
  })
})

describe('readBackupText', () => {
  it('rejects other files', () => {
    expect(() => readBackupText('not json')).toThrow(BackupError)
    expect(() => readBackupText('null')).toThrow(BackupError)
    expect(() => readBackupText('{"app":"other","version":1,"items":[]}')).toThrow(BackupError)
  })

  it('rejects a newer version', () => {
    expect(() => readBackupText('{"app":"crochet-tracker","version":2,"items":[]}')).toThrow(/version/)
  })

  it.each([
    ['an id that is not a UUID', { id: '../setup' }],
    ['a negative step', { step: -1 }],
    ['half a row', { total: 1.5 }],
    ['a missing grid', { grid: undefined }],
    ['a crossed grid', { grid: { left: 0.9, top: 0.1, right: 0.1, bottom: 0.9, cols: 5 } }],
    ['notes that are too long', { notes: 'a'.repeat(2001) }],
    ['a note for row 0', { rowNotes: { 0: 'a' } }],
    ['a note for a row that is not a number', { rowNotes: { first: 'a' } }],
    ['a row note that is not text', { rowNotes: { 1: 5 } }],
    ['an unknown chain gap', { chainGap: 5 }],
    ['zero copies', { copies: 0 }],
    ['an unknown mode', { mode: 'knit' }],
  ])('rejects %s', async (_description, changes) => {
    await expect(readWithChanges(filetProject, changes)).rejects.toThrow(BackupError)
  })

  it('rejects a lace chart with a missing round size', async () => {
    await expect(readWithChanges(laceProject, { total: 3 })).rejects.toThrow(BackupError)
  })

  it('keeps found round shapes and rejects broken ones', async () => {
    const outline = new Array(360).fill(0.2)
    const ring = { cx: 0.5, cy: 0.5, radii: [0.1, 0.3], outlines: [outline, outline] }
    const [item] = await readWithChanges(laceProject, { ring })
    expect(item.project.ring).toEqual(ring)

    const brokenRing = { ...ring, outlines: [outline, [0.2]] }
    await expect(readWithChanges(laceProject, { ring: brokenRing })).rejects.toThrow(BackupError)
  })

  it('rejects a photo that is not base64', async () => {
    const backup = JSON.parse(await createBackupText([createItem(filetProject)]))
    backup.items[0].photo = '***'
    expect(() => readBackupText(JSON.stringify(backup))).toThrow(BackupError)
  })
})
