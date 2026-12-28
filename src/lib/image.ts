import type { GrayImage } from './chartReader'

const MAX_PHOTO_SIDE_PX = 2000
const MAX_FILE_SIZE_MB = 25
const BYTES_PER_MB = 1024 * 1024
const JPEG_QUALITY = 0.9

/** An error whose message is safe and useful to show to the user. */
export class PhotoError extends Error {}

/** Throws a PhotoError when the file is not an image or is too big. */
export function checkPhotoFile(file: File): void {
  if (!file.type.startsWith('image/')) {
    throw new PhotoError('That file isn’t an image. Choose a photo of your chart.')
  }

  if (file.size > MAX_FILE_SIZE_MB * BYTES_PER_MB) {
    throw new PhotoError(`That photo is over ${MAX_FILE_SIZE_MB} MB. Choose a smaller one.`)
  }
}

/** Shrinks a size to fit the longest-side limit. Small photos keep their size. */
export function fitPhotoSize(width: number, height: number, maxSide = MAX_PHOTO_SIDE_PX) {
  const longestSide = Math.max(width, height)

  if (longestSide <= maxSide) {
    return { width, height }
  }

  const scale = maxSide / longestSide

  // Very thin images could round down to 0, which a canvas can't draw.
  return {
    width: Math.max(1, Math.round(width * scale)),
    height: Math.max(1, Math.round(height * scale)),
  }
}

/** Checks a chosen file and returns a smaller JPEG that is ready to save. */
export async function preparePhoto(file: File): Promise<Blob> {
  checkPhotoFile(file)

  const bitmap = await readPhoto(file)

  try {
    return await drawAsJpeg(bitmap)
  } finally {
    // Frees the full-size photo, which can use a lot of phone memory.
    bitmap.close()
  }
}

/** Turns a saved photo into brightness values, and shrinks it when maxSide is given. */
export async function readGrayImage(photo: Blob, maxSide = MAX_PHOTO_SIDE_PX): Promise<GrayImage> {
  const bitmap = await createImageBitmap(photo)

  try {
    const { width, height } = fitPhotoSize(bitmap.width, bitmap.height, maxSide)
    const canvas = document.createElement('canvas')
    canvas.width = width
    canvas.height = height

    const context = canvas.getContext('2d', { willReadFrequently: true })
    if (!context) {
      throw new Error('Canvas is not available')
    }

    context.imageSmoothingQuality = 'high'
    context.drawImage(bitmap, 0, 0, width, height)
    return { width, height, pixels: toGrayPixels(context.getImageData(0, 0, width, height)) }
  } finally {
    bitmap.close()
  }
}

function toGrayPixels({ data }: ImageData): Uint8Array {
  // Every pixel has 4 values: red, green, blue and transparency.
  const valuesPerPixel = 4
  const grayPixels = new Uint8Array(data.length / valuesPerPixel)

  for (let index = 0; index < grayPixels.length; index++) {
    const start = index * valuesPerPixel
    grayPixels[index] = (data[start] + data[start + 1] + data[start + 2]) / 3
  }

  return grayPixels
}

async function readPhoto(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file)
  } catch {
    // The file type can be wrong, or the browser can't open it (HEIC on Android).
    throw new PhotoError('This photo can’t be opened. Try a JPG or PNG, or take a screenshot of it.')
  }
}

async function drawAsJpeg(bitmap: ImageBitmap): Promise<Blob> {
  const size = fitPhotoSize(bitmap.width, bitmap.height)
  const canvas = document.createElement('canvas')
  canvas.width = size.width
  canvas.height = size.height

  const context = canvas.getContext('2d')
  if (!context) {
    throw new PhotoError('This photo couldn’t be prepared. Close other tabs and try again.')
  }

  // JPEG has no transparency, so a see-through PNG chart would turn black.
  context.fillStyle = 'white'
  context.fillRect(0, 0, size.width, size.height)
  context.drawImage(bitmap, 0, 0, size.width, size.height)

  const photo = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
  })

  if (!photo) {
    throw new PhotoError('This photo couldn’t be prepared. Close other tabs and try again.')
  }

  return photo
}
