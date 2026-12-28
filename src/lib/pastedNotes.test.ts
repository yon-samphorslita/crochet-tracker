import { describe, expect, it } from 'vitest'
import { readPastedNotes } from './pastedNotes'

function readNotes(text: string) {
  return readPastedNotes(text, 10).rowNotes
}

describe('readPastedNotes', () => {
  it('gives each numbered line to its row', () => {
    expect(readNotes('Round 1: ch 6, join\r\nRound 2: ch 5, skip 1 sc')).toEqual({
      1: 'ch 6, join',
      2: 'ch 5, skip 1 sc',
    })
  })

  it.each([
    'Rnd 3: 5 dc',
    'row 3. 5 dc',
    'R3: 5 dc',
    'Round 3 - 5 dc',
    '3. 5 dc',
    '3) 5 dc',
    '- **Round 3:** 5 dc',
    '**Round 3**: 5 dc',
    '* Round 3: 5 dc',
    '## Round 3:\n5 dc',
  ])('understands "%s"', (text) => {
    expect(readNotes(text)).toEqual({ 3: '5 dc' })
  })

  it('uses one note for several rows', () => {
    expect(readNotes('Rounds 2-4: sc around')).toEqual({ 2: 'sc around', 3: 'sc around', 4: 'sc around' })
    expect(readNotes('Rows 2, 4 and 6: turn')).toEqual({ 2: 'turn', 4: 'turn', 6: 'turn' })
  })

  it('adds lines without a number to the row above', () => {
    expect(readNotes('Round 1: ch 6\n3 dc in ring\n\nJoin')).toEqual({ 1: 'ch 6\n3 dc in ring\nJoin' })
  })

  it('leaves out text before the first row', () => {
    expect(readNotes('Flower doily\n1.5 mm hook\n```\nRound 1: ch 6\n```')).toEqual({ 1: 'ch 6' })
  })

  it('keeps repeat stars and side names', () => {
    expect(readNotes('Row 1 (right side): *ch 5, sc* 6 times')).toEqual({
      1: '(right side) *ch 5, sc* 6 times',
    })
  })

  it('reports rows that the chart does not have and notes that are too long', () => {
    const pastedNotes = readPastedNotes(`Row 1: ${'a'.repeat(501)}\nRow 2: ch 3\nRow 11: ch 4`, 10)
    expect(pastedNotes).toEqual({ rowNotes: { 2: 'ch 3' }, missingRows: [11], tooLongRows: [1] })
  })

  it('finds nothing in text without row numbers', () => {
    expect(readNotes('ch 6, join\n3 dc in ring')).toEqual({})
  })
})
