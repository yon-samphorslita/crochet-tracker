import { Navigate, useParams } from 'react-router'

/**
 * Tracking is added in step 3 of PLAN.md. Until then no chart can be set up,
 * so every project goes to the setup page.
 */
export function TrackPage() {
  const { id = '' } = useParams()

  // "replace" keeps the back button from landing here and redirecting again.
  return <Navigate to={`/projects/${id}/setup`} replace />
}
