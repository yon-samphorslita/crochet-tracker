import { db } from './db'

/** Returns null (not undefined) when missing, because useLiveQuery uses undefined for "loading". */
export async function getProjectPhoto(projectId: string): Promise<Blob | null> {
  const image = await db.images.get(projectId)
  return image?.blob ?? null
}
