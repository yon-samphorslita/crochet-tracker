import type { ReactNode } from 'react'

interface PageLayoutProps {
  children: ReactNode
}

/** Phone-width column shared by every page. */
export function PageLayout({ children }: PageLayoutProps) {
  // The safe area keeps the top links out from under the notch on an installed iPhone app.
  return (
    <main className="mx-auto min-h-dvh max-w-md px-4 pt-[max(1.5rem,env(safe-area-inset-top))] pb-6">
      {children}
    </main>
  )
}
