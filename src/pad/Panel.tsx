import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  /** Shown at the right of the title. */
  aside?: ReactNode
  children: ReactNode
}

/** A titled box in the pad. Its content scrolls inside it. */
export function Panel({ title, aside, children }: PanelProps) {
  return (
    <section
      aria-label={title}
      className="flex min-h-0 flex-col rounded border border-border bg-panel"
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2 className="text-xs tracking-wide text-muted uppercase">{title}</h2>
        {aside}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  )
}
