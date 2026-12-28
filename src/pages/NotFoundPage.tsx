import { Link } from 'react-router'
import { PageLayout } from '../components/PageLayout'

export function NotFoundPage() {
  return (
    <PageLayout>
      <h1 className="mb-2 text-3xl">Nothing here</h1>
      <p className="mb-4 text-muted">
        This page doesn’t exist, or the project was deleted or saved in a different browser.
      </p>
      <Link to="/" className="inline-flex min-h-11 items-center font-semibold text-berry underline">
        Go to your projects
      </Link>
    </PageLayout>
  )
}
