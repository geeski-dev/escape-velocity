import { useId, useState, type KeyboardEvent, type ReactNode } from 'react'

/** Where a collapsed panel goes: to a thin strip at its left, or down to its row of tabs. */
type CollapseDirection = 'left' | 'down'

interface PanelTab<Title extends string> {
  title: Title
  /** Shown beside the title, whichever tab is open. It sums up what the tab holds. */
  label?: ReactNode
  /** The tab's own controls, shown at the right of the tabs while it is open. */
  controls?: ReactNode
  content: ReactNode
}

interface TabbedPanelProps<Title extends string> {
  name: string
  collapses: CollapseDirection
  tabs: PanelTab<Title>[]
  /** The title of the open tab. The panel's owner keeps it, because a Run can change it. */
  openTab: Title
  onOpenTab: (title: Title) => void
  /**
   * Where the pad's layout puts the panel, and how big. A collapsed panel carries
   * `data-collapsed`, so that these classes can leave its size to what is left of it.
   */
  className?: string
}

/**
 * A box in the pad that shows one of its tabs at a time and can be collapsed. Every tab's content
 * stays mounted, open or not, and scrolls inside the box.
 */
export function TabbedPanel<Title extends string>({
  name,
  collapses,
  tabs,
  openTab,
  onOpenTab,
  className = '',
}: TabbedPanelProps<Title>) {
  // Kept here and nowhere else: a reload shows every panel in full.
  const [collapsed, setCollapsed] = useState(false)
  const id = useId()
  const contentId = (index: number) => `${id}-${index}`
  const isStrip = collapsed && collapses === 'left'

  /** The arrow keys, Home and End move between tabs and open the one they reach. */
  function moveByKey(event: KeyboardEvent<HTMLDivElement>) {
    // With another key held it is the browser's: Alt or Cmd and an arrow go back a page.
    if (event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return
    const from = tabs.findIndex(({ title }) => title === openTab)
    const target = {
      ArrowLeft: (from - 1 + tabs.length) % tabs.length,
      ArrowRight: (from + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1,
    }[event.key]
    if (target === undefined) return
    event.preventDefault()
    onOpenTab(tabs[target].title)
    event.currentTarget.querySelectorAll<HTMLElement>('[role=tab]')[target].focus()
  }

  return (
    <section
      aria-label={name}
      data-collapsed={collapsed || undefined}
      className={`flex min-h-0 flex-col rounded border border-border bg-panel ${className}`}
    >
      <div
        className={`flex items-center gap-3 px-3 ${collapsed ? '' : 'border-b border-border'}`}
      >
        <div
          role="tablist"
          aria-label={name}
          onKeyDown={moveByKey}
          className={`flex gap-4 ${isStrip ? 'hidden' : ''}`}
        >
          {tabs.map(({ title, label }, index) => (
            <button
              key={title}
              type="button"
              role="tab"
              aria-selected={title === openTab}
              aria-controls={contentId(index)}
              // One stop for the Tab key; the arrow keys reach the others.
              tabIndex={title === openTab ? 0 : -1}
              onClick={() => onOpenTab(title)}
              className="border-b-2 border-transparent pt-2 pb-1.5 text-xs text-muted hover:text-accent aria-selected:border-accent aria-selected:text-text"
            >
              <span className="tracking-wide uppercase">{title}</span>
              {/* The space is for the tab's name, which would otherwise run the two together. */}
              {label && <span className="ml-1"> {label}</span>}
            </button>
          ))}
        </div>
        <div className="ml-auto flex items-center gap-3 py-2">
          {tabs.find(({ title }) => title === openTab)?.controls}
          <button
            type="button"
            aria-expanded={!collapsed}
            aria-label={`${collapsed ? 'Expand' : 'Collapse'} ${name.toLowerCase()}`}
            onClick={() => setCollapsed(!collapsed)}
            className="text-muted hover:text-accent"
          >
            <Arrow pointing={ARROW[collapses][collapsed ? 'expand' : 'collapse']} />
          </button>
        </div>
      </div>
      {tabs.map(({ title, content }, index) => (
        <div
          key={title}
          id={contentId(index)}
          role="tabpanel"
          aria-label={title}
          hidden={collapsed || title !== openTab}
          className="relative min-h-0 flex-1 overflow-auto"
        >
          {/* For a screen reader's list of headings: the content's own headings go under it. */}
          <h2 className="sr-only">{title}</h2>
          {content}
        </div>
      ))}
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
