import { useLiveQuery } from 'dexie-react-hooks'
import { Link } from 'react-router'
import type { Project } from '../db/db'
import { getProjectPhoto } from '../db/images'
import { getProgress } from '../lib/progress'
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
  const progress = getProgress(project)

  if (progress.status === 'notSetUp') {
    return 'Chart not set up yet'
  }

  if (progress.status === 'finished') {
    return 'Finished'
  }

  const rowName = project.mode === 'lace' ? 'Round' : 'Row'
  const rowText = `${rowName} ${progress.row} of ${project.total}`

  if (project.copies === 1) {
    return rowText
  }

  return `${rowText}, copy ${progress.copy}`
}
