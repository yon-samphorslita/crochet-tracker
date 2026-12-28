import { Dexie, type EntityTable } from 'dexie'

export type Mode = 'filet' | 'lace'

export interface Project {
  id: string
  name: string
  mode: Mode
  notes: string
  // filet: grid edges as 0-1 fractions of the image
  grid?: { left: number; top: number; right: number; bottom: number; cols: number }
  // where row 1 begins
  startSide: 'left' | 'right'
  // lace: ring center and one radius per round, as fractions of image width
  ring?: { cx: number; cy: number; radii: number[] }
  // rows or rounds in the chart, 0 until setup is done
  total: number
  // null = keep repeating (long scarves)
  copies: number | null
  // rows completed since the start
  step: number
  // squares done in the current row, back to 0 when step changes
  squareCount: number
  createdAt: number
  updatedAt: number
}

// Photos have their own table because saving progress rewrites the whole
// project record, and a photo is too big to rewrite on every tap.
export interface ProjectImage {
  projectId: string
  blob: Blob
}

class CrochetDatabase extends Dexie {
  projects!: EntityTable<Project, 'id'>
  images!: EntityTable<ProjectImage, 'projectId'>

  constructor() {
    super('crochet-tracker')

    // Only the fields we look up or sort by are listed here.
    this.version(1).stores({
      projects: 'id, updatedAt',
      images: 'projectId',
    })
  }
}

export const db = new CrochetDatabase()
