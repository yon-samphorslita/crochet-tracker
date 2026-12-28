export type Side = 'left' | 'right'

/** The parts of a project that decide where the user is in the chart. */
export interface ProgressInput {
  step: number
  total: number
  copies: number | null
  startSide: Side
}

export interface WorkingProgress {
  status: 'working'
  // The current row, or the current round on a lace chart.
  row: number
  copy: number
  // The side the current row moves to. Lace rounds don't use it.
  workToward: Side
}

export type Progress = { status: 'notSetUp' } | { status: 'finished' } | WorkingProgress

/** Lace charts count rounds, filet charts count rows. */
export function getRowName(mode: 'filet' | 'lace'): string {
  return mode === 'lace' ? 'Round' : 'Row'
}

/** Works out the current row, copy and direction from the saved step. */
export function getProgress({ step, total, copies, startSide }: ProgressInput): Progress {
  // Checked first, because the math below can't divide by 0.
  if (total === 0) {
    return { status: 'notSetUp' }
  }

  // Checked before the row, or a finished piece would show row 1 of an extra copy.
  if (copies !== null && step >= total * copies) {
    return { status: 'finished' }
  }

  return {
    status: 'working',
    row: (step % total) + 1,
    copy: Math.floor(step / total) + 1,
    workToward: getWorkToward(step, startSide),
  }
}

/** Returns the step after finishing a row. Nothing changes once the piece is finished. */
export function getNextStep(input: ProgressInput): number {
  if (getProgress(input).status !== 'working') {
    return input.step
  }

  return input.step + 1
}

export function getPreviousStep(step: number): number {
  return Math.max(0, step - 1)
}

// Uses step, not row, because the work is turned after every row, even between
// copies. With an odd number of rows, copy 2 starts from the other side.
function getWorkToward(step: number, startSide: Side): Side {
  const isStartingFromStartSide = step % 2 === 0

  if (isStartingFromStartSide) {
    return getOppositeSide(startSide)
  }

  return startSide
}

function getOppositeSide(side: Side): Side {
  return side === 'left' ? 'right' : 'left'
}
