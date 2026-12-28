import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import type { Project } from '../db/db'
import { getProjectPhoto } from '../db/images'
import { PhotoImage } from './PhotoImage'

interface ProjectCardProps {
  project: Project
}

export function ProjectCard({ project }: ProjectCardProps) {
  const photo = useLiveQuery(() => getProjectPhoto(project.id), [project.id])

  return (
    <Link
      to={`/projects/${project.id}`}
      className="flex items-center gap-4 rounded-2xl border border-line bg-white p-3 hover:bg-soft"
    >
      <div className="size-20 shrink-0 overflow-hidden rounded-xl bg-soft">
        {/* The project name is right beside the photo, so the alt text stays empty. */}
        {photo && <PhotoImage photo={photo} alt="" className="size-full object-cover" />}
      </div>
      <div className="min-w-0">
        <h2 className="text-lg leading-snug wrap-break-word">{project.name}</h2>
        <p className="text-muted">{getStatusText(project)}</p>
      </div>
    </Link>
  )
}

function getStatusText(project: Project): string {
  if (project.total === 0) {
    return 'Chart not set up yet'
  }

  if (project.mode === 'lace') {
    return `${project.step} rounds done`
  }

  return `${project.step} rows done`
}
