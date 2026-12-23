import { useState, type ReactNode } from 'react'

/** Where a collapsed panel goes: to a thin strip at its left, or down to its header. */
type CollapseDirection = 'left' | 'down'

interface PanelProps {
  title: string
  /** The title is a file's name, so it is shown as typed. */
  isFileName?: boolean
  /** Shown at the right of the title. */
  aside?: ReactNode
  /**
   * Gives the panel a collapse button in the pad's narrow layout. The wide layout has no
   * button and shows a collapsed panel in full. A panel without this can't be collapsed.
   */
  collapses?: CollapseDirection
  /** Shown in the header while the panel is collapsed, to stand for the content it hides. */
  whenCollapsed?: ReactNode
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
  children: ReactNode
}

/*
 * Collapsing belongs to the narrow layout, so every class it adds starts `@max-[1200px]:`,
 * the pad's width under which the layout is narrow (see Pad.tsx). A collapsed panel also
 * carries `data-collapsed`, so that the pad's own classes can size it to what is left.
 */

/** A titled box in the pad. Its content scrolls inside it. */
export function Panel({
  title,
  isFileName = false,
  aside,
  collapses,
  whenCollapsed,
  className = '',
  children,
}: PanelProps) {
  // Kept here and nowhere else: a reload shows every panel in full.
  const [collapsed, setCollapsed] = useState(false)
  const isStrip = collapsed && collapses === 'left'
  const isHeaderOnly = collapsed && collapses === 'down'
  return (
    <section
      aria-label={title}
      data-collapsed={collapsed || undefined}
      className={`flex min-h-0 flex-col rounded border border-border bg-panel ${className}`}
    >
      <div
        className={`flex items-center gap-3 border-b border-border px-3 py-2 ${isHeaderOnly ? '@max-[1200px]:border-b-0' : ''}`}
      >
        <h2
          className={`text-xs text-muted ${isFileName ? 'font-code' : 'tracking-wide uppercase'} ${isStrip ? '@max-[1200px]:hidden' : ''}`}
        >
          {title}
        </h2>
        <div className="ml-auto flex items-center gap-3">
          {collapsed && whenCollapsed && <div className="@min-[1200px]:hidden">{whenCollapsed}</div>}
          {aside}
          {collapses && (
            <button
              type="button"
              aria-expanded={!collapsed}
              aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${title}`}
              onClick={() => setCollapsed(!collapsed)}
              className="text-muted hover:text-accent @min-[1200px]:hidden"
            >
              <Arrow pointing={ARROW[collapses][collapsed ? 'expand' : 'collapse']} />
            </button>
          )}
        </div>
      </div>
      <div className={`min-h-0 flex-1 overflow-auto ${collapsed ? '@max-[1200px]:hidden' : ''}`}>
        {children}
      </div>
    </section>
  )
}

type Pointing = 'left' | 'right' | 'up' | 'down'

/** The way a panel's button points: where the panel goes when it collapses, and back from there. */
const ARROW: Record<CollapseDirection, { collapse: Pointing; expand: Pointing }> = {
  left: { collapse: 'left', expand: 'right' },
  down: { collapse: 'down', expand: 'up' },
}

/** The arrow is drawn pointing left. */
const TURNED: Record<Pointing, string> = {
  left: '',
  up: 'rotate-90',
  right: 'rotate-180',
  down: '-rotate-90',
}

/** A "<" drawn as a line, so that it can point any way and takes the text's colour. */
function Arrow({ pointing }: { pointing: Pointing }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 12 12"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.5"
      strokeLinecap="round"
      strokeLinejoin="round"
      className={`size-4 ${TURNED[pointing]}`}
    >
      <path d="M7.5 2.5 4 6l3.5 3.5" />
    </svg>
  )
}
