import type { ReactNode } from 'react'
import { BackLink, type BackLinkProps } from './BackLink'

interface ScreenProps {
  title: string
  children: ReactNode
  /** The way back, shown under the rest. The main menu has none. */
  back?: BackLinkProps
}

/** What every screen but the pad looks like: a title, what the screen says, and a way back. */
export function Screen({ title, children, back }: ScreenProps) {
  return (
    <main className="min-h-screen bg-surface p-12 font-code text-text">
      <h1 className="mb-6 text-muted">{title}</h1>
      {children}
      {back && (
        <p className="mt-8">
          <BackLink {...back} />
        </p>
      )}
    </main>
  )
}
