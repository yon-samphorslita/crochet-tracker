import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router'
import { ChartView } from '../components/ChartView'
import { GridSetupForm } from '../components/GridSetupForm'
import { PageLayout } from '../components/PageLayout'
import { getProjectPhoto } from '../db/images'
import { getProject } from '../db/projects'
import { NotFoundPage } from './NotFoundPage'

/** Lines up the grid on filet charts. Lace rings are added in step 4 of PLAN.md. */
export function SetupPage() {
  const { id = '' } = useParams()
  const navigate = useNavigate()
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

      {!photo && <p className="text-muted">The photo for this project is missing.</p>}

      {photo && project.mode === 'filet' && (
        <GridSetupForm project={project} photo={photo} onSaved={() => navigate(`/projects/${id}`, { replace: true })} />
      )}

      {photo && project.mode === 'lace' && (
        <>
          <ChartView photo={photo} alt={`Chart for ${project.name}`} />
          <p className="mt-4 text-muted">Your chart is saved. Round tracking isn’t ready yet.</p>
        </>
      )}
    </PageLayout>
  )
}
