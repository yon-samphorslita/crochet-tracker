import { describe, expect, it } from 'vitest'
import { getNextStep, getPreviousStep, getProgress, type ProgressInput } from './progress'

// Like the heart chart: an odd number of rows, worked twice.
const heart: ProgressInput = { step: 0, total: 19, copies: 2, startSide: 'right' }

describe('getProgress', () => {
  it('starts at row 1, working away from the start side', () => {
    expect(getProgress(heart)).toEqual({ status: 'working', row: 1, copy: 1, workToward: 'left' })
    expect(getProgress({ ...heart, startSide: 'left' })).toMatchObject({ workToward: 'right' })
  })

  it('turns the work on row 2', () => {
    expect(getProgress({ ...heart, step: 1 })).toMatchObject({ row: 2, workToward: 'right' })
  })

  it('stays in the same copy on the last row', () => {
    expect(getProgress({ ...heart, step: 18 })).toMatchObject({ row: 19, copy: 1 })
  })

  it('starts copy 2 from the other side when the row count is odd', () => {
    expect(getProgress({ ...heart, step: 19 })).toMatchObject({ row: 1, copy: 2, workToward: 'right' })
  })

  it('starts copy 2 from the same side when the row count is even', () => {
    const progress = getProgress({ ...heart, total: 20, step: 20 })
    expect(progress).toMatchObject({ row: 1, copy: 2, workToward: 'left' })
  })

  it('is finished after the last row of the last copy', () => {
    expect(getProgress({ ...heart, step: 37 })).toMatchObject({ row: 19, copy: 2 })
    expect(getProgress({ ...heart, step: 38 })).toEqual({ status: 'finished' })
  })

  it('never finishes when the chart keeps repeating', () => {
    const progress = getProgress({ ...heart, copies: null, step: 1900 })
    expect(progress).toMatchObject({ status: 'working', row: 1, copy: 101 })
  })

  it('is not set up when the total is 0', () => {
    expect(getProgress({ ...heart, total: 0 })).toEqual({ status: 'notSetUp' })
  })
})

describe('getNextStep', () => {
  it('adds one row', () => {
    expect(getNextStep({ ...heart, step: 4 })).toBe(5)
  })

  it('does nothing when the piece is finished', () => {
    expect(getNextStep({ ...heart, step: 38 })).toBe(38)
  })

  it('does nothing before the chart is set up', () => {
    expect(getNextStep({ ...heart, total: 0 })).toBe(0)
  })
})

describe('getPreviousStep', () => {
  it('goes back one row', () => {
    expect(getPreviousStep(19)).toBe(18)
  })

  it('stays at 0', () => {
    expect(getPreviousStep(0)).toBe(0)
  })
})
