import { PageLayout } from '../components/PageLayout'

/** Shown when a page crashes, for example when the browser blocks saved data. */
export function ErrorPage() {
  return (
    <PageLayout>
      <h1 className="mb-2 text-3xl">Something went wrong</h1>
      <p className="mb-4 text-muted">
        Your projects couldn’t be opened. If you’re in a private window, try a normal one.
      </p>
      {/* A full page load, not a router link, so the database is opened again. */}
      <a href="/" className="inline-flex min-h-11 items-center font-semibold text-berry underline">
        Reload the app
      </a>
    </PageLayout>
  )
}
