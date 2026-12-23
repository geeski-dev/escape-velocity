import type { ReactNode } from 'react'

interface PanelProps {
  title: string
  /** The title is a file's name, so it is shown as typed. */
  isFileName?: boolean
  /** Shown at the right of the title. */
  aside?: ReactNode
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
  children: ReactNode
}

/** A titled box in the pad. Its content scrolls inside it. */
export function Panel({ title, isFileName = false, aside, className = '', children }: PanelProps) {
  return (
    <section
      aria-label={title}
      className={`flex min-h-0 flex-col rounded border border-border bg-panel ${className}`}
    >
      <div className="flex items-center justify-between border-b border-border px-3 py-2">
        <h2
          className={`text-xs text-muted ${isFileName ? 'font-code' : 'tracking-wide uppercase'}`}
        >
          {title}
        </h2>
        {aside}
      </div>
      <div className="min-h-0 flex-1 overflow-auto">{children}</div>
    </section>
  )
}
