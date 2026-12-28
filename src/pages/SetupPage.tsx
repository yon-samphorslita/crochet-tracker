import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useParams } from 'react-router'
import { PageLayout } from '../components/PageLayout'
import { PhotoImage } from '../components/PhotoImage'
import { getProjectPhoto } from '../db/images'
import { getProject } from '../db/projects'
import { NotFoundPage } from './NotFoundPage'

/** Shows the saved chart for now. Lining up the grid is added in step 2 of PLAN.md. */
export function SetupPage() {
  const { id = '' } = useParams()
  const project = useLiveQuery(() => getProject(id), [id])
  const photo = useLiveQuery(() => getProjectPhoto(id), [id])

  if (project === undefined || photo === undefined) {
    return <PageLayout>Loading your chart…</PageLayout>
  }

  if (project === null) {
    return <NotFoundPage />
  }

  return (
    <PageLayout>
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-berry underline">
        Your projects
      </Link>
      <h1 className="mt-2 mb-4 text-3xl wrap-break-word">{project.name}</h1>

      {photo && (
        <PhotoImage
          photo={photo}
          alt={`Chart for ${project.name}`}
          className="w-full rounded-xl border border-line bg-white"
        />
      )}
      {!photo && <p className="text-muted">The photo for this project is missing.</p>}

      <p className="mt-4 text-muted">Your chart is saved. Row tracking isn’t ready yet.</p>
    </PageLayout>
  )
}
