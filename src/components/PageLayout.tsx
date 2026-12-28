import type { ReactNode } from 'react'

interface PageLayoutProps {
  children: ReactNode
}

/** Phone-width column shared by every page. */
export function PageLayout({ children }: PageLayoutProps) {
  return <main className="mx-auto min-h-dvh max-w-md px-4 py-6">{children}</main>
}
