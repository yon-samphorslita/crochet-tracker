import { useLiveQuery } from 'dexie-react-hooks'
import { Link, useNavigate, useParams } from 'react-router'
import { DeleteProjectSection } from '../components/DeleteProjectSection'
import { GridSetupForm } from '../components/GridSetupForm'
import { PageLayout } from '../components/PageLayout'
import { RingSetupForm } from '../components/RingSetupForm'
import { getProjectPhoto } from '../db/images'
import { getProject } from '../db/projects'
import { NotFoundPage } from './NotFoundPage'

/** Lines up the grid on filet charts, or the rounds on lace charts. */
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

  // "replace" makes the back button skip the setup page after saving.
  function openTracking() {
    navigate(`/projects/${id}`, { replace: true })
  }

  // "replace" keeps the back button from opening the deleted project.
  function openProjects() {
    navigate('/', { replace: true })
  }

  return (
    <PageLayout>
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-berry underline">
        Your projects
      </Link>
      <h1 className="mt-2 mb-4 text-3xl wrap-break-word">{project.name}</h1>

      {!photo && <p className="text-muted">The photo for this project is missing. You can delete the project and add it again.</p>}

      {photo && project.mode === 'filet' && (
        <GridSetupForm project={project} photo={photo} onSaved={openTracking} />
      )}
      {photo && project.mode === 'lace' && (
        <RingSetupForm project={project} photo={photo} onSaved={openTracking} />
      )}

      <DeleteProjectSection projectId={project.id} projectName={project.name} onDeleted={openProjects} />
    </PageLayout>
  )
}
