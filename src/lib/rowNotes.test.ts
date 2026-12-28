import { describe, expect, it } from 'vitest'
import { setRowNote } from './rowNotes'

describe('setRowNote', () => {
  const rowNotes = { 1: 'Chain 6', 3: '5 dc in each arch' }

  it('adds and replaces a note without changing the original', () => {
    expect(setRowNote(rowNotes, 2, 'Slip stitch')).toEqual({ ...rowNotes, 2: 'Slip stitch' })
    expect(setRowNote(rowNotes, 1, 'Chain 8')).toEqual({ ...rowNotes, 1: 'Chain 8' })
    expect(rowNotes).toEqual({ 1: 'Chain 6', 3: '5 dc in each arch' })
  })

  it('removes a blank note', () => {
    expect(setRowNote(rowNotes, 3, '  \n')).toEqual({ 1: 'Chain 6' })
  })
})
