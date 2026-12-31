import type { KeyboardEvent, ReactNode } from 'react'

export interface TabInList<Title extends string> {
  title: Title
  /** Shown beside the title, whichever tab is open. */
  label?: ReactNode
  /** The id of the element the tab shows its content in. */
  contentId: string
}

interface TabListProps<Title extends string> {
  name: string
  tabs: TabInList<Title>[]
  openTab: Title
  onOpenTab: (title: Title) => void
  /** Called after a tab is pressed, and not when an arrow key reaches it, which leaves the focus on it. */
  onPress?: () => void
  /** How the titles are set. */
  titleClassName: string
  className?: string
}

/** A row of tabs, one of them open. The arrow keys, Home and End move between them. */
export function TabList<Title extends string>({
  name,
  tabs,
  openTab,
  onOpenTab,
  onPress,
  titleClassName,
  className = '',
}: TabListProps<Title>) {
  /** Opens the tab that the key reaches. */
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
    <div
      role="tablist"
      aria-label={name}
      onKeyDown={moveByKey}
      className={`flex gap-4 ${className}`}
    >
      {tabs.map(({ title, label, contentId }) => (
        <button
          key={title}
          type="button"
          role="tab"
          aria-selected={title === openTab}
          aria-controls={contentId}
          // One stop for the Tab key; the arrow keys reach the others.
          tabIndex={title === openTab ? 0 : -1}
          onClick={() => {
            onOpenTab(title)
            onPress?.()
          }}
          className="shrink-0 border-b-2 border-transparent pt-2 pb-1.5 text-xs text-muted hover:text-accent aria-selected:border-accent aria-selected:text-text"
        >
          <span className={titleClassName}>{title}</span>
          {/* The space is for the tab's name, which would otherwise run the two together. */}
          {label && <span className="ml-1"> {label}</span>}
        </button>
      ))}
    </div>
  )
}
