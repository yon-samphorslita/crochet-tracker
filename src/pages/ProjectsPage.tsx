import { useLiveQuery } from 'dexie-react-hooks'
import { useState } from 'react'
import { useNavigate } from 'react-router'
import { AddProjectForm } from '../components/AddProjectForm'
import { BackupSection } from '../components/BackupSection'
import { Button } from '../components/Button'
import { PageLayout } from '../components/PageLayout'
import { ProjectCard } from '../components/ProjectCard'
import { listProjects } from '../db/projects'

export function ProjectsPage() {
  const navigate = useNavigate()
  const projects = useLiveQuery(listProjects)
  const [isAdding, setIsAdding] = useState(false)

  if (isAdding) {
    return (
      <PageLayout>
        <AddProjectForm
          onCreated={(projectId) => navigate(`/projects/${projectId}/setup`)}
          onCancel={() => setIsAdding(false)}
        />
      </PageLayout>
    )
  }

  // Undefined means the database is still loading.
  if (!projects) {
    return <PageLayout>Loading your projects…</PageLayout>
  }

  return (
    <PageLayout>
      <h1 className="mb-6 text-3xl">Your projects</h1>

      {projects.length === 0 && (
        <p className="mb-6 text-muted">
          Add a photo of a crochet chart to start. Your charts stay on this phone.
        </p>
      )}

      <ul className="mb-6 flex flex-col gap-3 empty:hidden">
        {projects.map((project) => (
          <li key={project.id}>
            <ProjectCard project={project} />
          </li>
        ))}
      </ul>

      <Button className="w-full" onClick={() => setIsAdding(true)}>
        Add project
      </Button>

      <BackupSection hasProjects={projects.length > 0} />
    </PageLayout>
  )
}
