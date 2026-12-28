import { describe, expect, it } from 'vitest'
import { checkPhotoFile, fitPhotoSize, PhotoError } from './image'

describe('fitPhotoSize', () => {
  it('shrinks a wide photo to 2000 px across', () => {
    expect(fitPhotoSize(4000, 3000)).toEqual({ width: 2000, height: 1500 })
  })

  it('shrinks a tall photo to 2000 px high', () => {
    expect(fitPhotoSize(3000, 4000)).toEqual({ width: 1500, height: 2000 })
  })

  it('does not enlarge a small photo', () => {
    expect(fitPhotoSize(800, 600)).toEqual({ width: 800, height: 600 })
  })

  it('never returns a side of 0', () => {
    expect(fitPhotoSize(10000, 1)).toEqual({ width: 2000, height: 1 })
  })
})

describe('checkPhotoFile', () => {
  it('accepts an image', () => {
    const file = new File(['photo'], 'chart.jpg', { type: 'image/jpeg' })
    expect(() => checkPhotoFile(file)).not.toThrow()
  })

  it('rejects a file that is not an image', () => {
    const file = new File(['text'], 'chart.pdf', { type: 'application/pdf' })
    expect(() => checkPhotoFile(file)).toThrow(PhotoError)
  })

  it('rejects a file over the size limit', () => {
    const tooManyBytes = new Uint8Array(25 * 1024 * 1024 + 1)
    const file = new File([tooManyBytes], 'chart.jpg', { type: 'image/jpeg' })
    expect(() => checkPhotoFile(file)).toThrow(PhotoError)
  })
})
