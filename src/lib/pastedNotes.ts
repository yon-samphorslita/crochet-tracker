import { MAX_ROW_NOTE_LENGTH } from './limits'
import type { RowNotes } from './rowNotes'

// "Round 3", "Rnd 3", "Row 3" or "R3".
const ROW_NAME = String.raw`(?:rounds?|rnds?|rds?|rows?|r)\.?\s*`
// "3", "3-5", "2 and 4" or "2, 4, 6".
const ROW_NUMBERS = String.raw`(\d{1,4}(?:\s*(?:-|–|—|to|and|&|,)\s*\d{1,4})*)`
// Bullets, headings and bold marks that are often copied along with the text.
const LINE_START = String.raw`^[\s>#•-]*(?:\*\s+)?(?:\*\*)?`
// Something like "(right side)" between the number and the colon. It is kept in the note.
const SIDE_TEXT = String.raw`\s*(\([^)]*\))?\s*(?:\*\*)?\s*`

const NAMED_ROW = new RegExp(`${LINE_START}${ROW_NAME}${ROW_NUMBERS}${SIDE_TEXT}[:.)–—-](?:\\*\\*)?(.*)$`, 'i')
// Without a name, a space must follow, so "1.5 mm hook" is not read as row 1.
const NUMBER_ONLY = new RegExp(`${LINE_START}${ROW_NUMBERS}${SIDE_TEXT}[:.)](?:\\*\\*)?(\\s.*)?$`, 'i')

export interface PastedNotes {
  rowNotes: RowNotes
  // Row numbers the chart doesn't have.
  missingRows: number[]
  // Rows whose note is over the length limit.
  tooLongRows: number[]
}

/** Splits a pasted pattern into one note per row. Lines without a number continue the row above. */
export function readPastedNotes(text: string, totalRows: number): PastedNotes {
  const linesByRow = new Map<number, string[]>()
  let currentRows: number[] = []

  for (const line of text.split(/\r?\n/)) {
    const rowStart = readRowStart(line)
    if (rowStart) {
      currentRows = rowStart.rows
    }

    const noteLine = rowStart ? rowStart.note : line.trim()
    // ``` marks the start or end of a copied code block. It is not part of the pattern.
    if (noteLine === '' || noteLine.startsWith('```')) {
      continue
    }

    // Text before the first row, such as a title, has no rows yet and is left out.
    for (const row of currentRows) {
      const rowLines = linesByRow.get(row) ?? []
      rowLines.push(noteLine)
      linesByRow.set(row, rowLines)
    }
  }

  return sortNotes(linesByRow, totalRows)
}

function readRowStart(line: string): { rows: number[]; note: string } | null {
  const match = NAMED_ROW.exec(line) ?? NUMBER_ONLY.exec(line)
  if (!match) {
    return null
  }

  const [, numbersText, sideText = '', noteText = ''] = match
  return {
    rows: readRowNumbers(numbersText),
    note: `${sideText} ${noteText.trim()}`.trim(),
  }
}

/** Turns "2, 4-6" into 2, 4, 5 and 6. */
function readRowNumbers(numbersText: string): number[] {
  const rows = new Set<number>()

  for (const part of numbersText.split(/,|and|&/i)) {
    const [first, last = first] = part.split(/-|–|—|to/i).map(Number)
    for (let row = first; row <= last; row++) {
      rows.add(row)
    }
  }

  return [...rows]
}

/** Separates the notes that can be used from the ones that can't. */
function sortNotes(linesByRow: Map<number, string[]>, totalRows: number): PastedNotes {
  const pastedNotes: PastedNotes = { rowNotes: {}, missingRows: [], tooLongRows: [] }

  for (const [row, lines] of linesByRow) {
    const note = lines.join('\n')

    if (row < 1 || row > totalRows) {
      pastedNotes.missingRows.push(row)
    } else if (note.length > MAX_ROW_NOTE_LENGTH) {
      pastedNotes.tooLongRows.push(row)
    } else {
      pastedNotes.rowNotes[row] = note
    }
  }

  return pastedNotes
}
