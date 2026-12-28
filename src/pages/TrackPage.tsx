import { useLiveQuery } from 'dexie-react-hooks'
import { Link, Navigate, useParams } from 'react-router'
import { FiletTracker } from '../components/FiletTracker'
import { LaceTracker } from '../components/LaceTracker'
import { PageLayout } from '../components/PageLayout'
import { getProjectPhoto } from '../db/images'
import { getProject } from '../db/projects'
import { NotFoundPage } from './NotFoundPage'

const LINK_CLASSES = 'inline-flex min-h-11 items-center font-semibold text-berry underline'

/** Tracks rows on filet charts, or rounds on lace charts. */
export function TrackPage() {
  const { id = '' } = useParams()
  const project = useLiveQuery(() => getProject(id), [id])
  const photo = useLiveQuery(() => getProjectPhoto(id), [id])

  if (project === undefined || photo === undefined) {
    return <PageLayout>Loading your chart…</PageLayout>
  }

  if (project === null) {
    return <NotFoundPage />
  }

  const isSetUp = project.mode === 'lace' ? project.ring : project.grid

  if (!isSetUp) {
    // "replace" keeps the back button from landing here and redirecting again.
    return <Navigate to={`/projects/${id}/setup`} replace />
  }

  return (
    <PageLayout>
      <nav className="flex justify-between gap-4">
        <Link to="/" className={LINK_CLASSES}>
          Your projects
        </Link>
        <Link to={`/projects/${id}/setup`} className={LINK_CLASSES}>
          Chart setup
        </Link>
      </nav>
      <h1 className="mt-2 mb-4 text-3xl wrap-break-word">{project.name}</h1>

      {photo && project.grid && <FiletTracker project={project} grid={project.grid} photo={photo} />}
      {photo && project.ring && <LaceTracker project={project} ring={project.ring} photo={photo} />}
      {!photo && <p className="text-muted">The photo for this project is missing.</p>}
    </PageLayout>
  )
}
