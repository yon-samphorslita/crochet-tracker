import { Dexie, type EntityTable } from 'dexie'
import type { ChainGap } from '../lib/filetPattern'
import type { Grid } from '../lib/grid'
import type { Ring } from '../lib/ring'
import type { RowNotes } from '../lib/rowNotes'

export type Mode = 'filet' | 'lace'

export interface Project {
  id: string
  name: string
  mode: Mode
  // shown on every row
  notes: string
  // shown only on their own row or round, missing in older projects
  rowNotes?: RowNotes
  // filet only
  grid?: Grid
  // filet only, missing in older projects
  chainGap?: ChainGap
  // where row 1 begins
  startSide: 'left' | 'right'
  // lace only
  ring?: Ring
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
