import { useEffect, useEffectEvent, useRef, useState, type ReactNode } from 'react'
import { Link, useNavigate } from 'react-router'
import type { BackLinkProps } from './BackLink'
import { Screen } from './Screen'

interface MenuOption {
  /** The path the option opens. */
  to: string
  label: ReactNode
}

interface MenuProps {
  title: string
  options: readonly MenuOption[]
  /** Shown in place of the options when there are none. */
  emptyText?: string
  /** The screen before this one. Escape goes there, and so does a link under the options. */
  back?: BackLinkProps
}

/**
 * A list of links with an arrow at the current one. The arrow follows keyboard focus: an
 * option that gets it, by Tab, a key or the mouse, is the current one. When the focus leaves
 * the options the arrow stays where it was, and the keys carry on from there.
 */
export function Menu({ title, options, emptyText, back }: MenuProps) {
  const navigate = useNavigate()
  const list = useRef<HTMLUListElement>(null)
  /** The place in `options` of the one the arrow is at. */
  const [current, setCurrent] = useState(0)

  /** Moves the focus to an option. The arrow follows it. */
  const focusOption = (index: number) => list.current?.querySelectorAll('a')[index]?.focus()

  // Always the first: a menu is mounted anew each time it is opened.
  useEffect(() => list.current?.querySelector('a')?.focus(), [])

  const onKeyDown = useEffectEvent((event: KeyboardEvent) => {
    // With a modifier the key is the browser's own: Cmd+Up scrolls, Alt+Down is the system's.
    if (event.metaKey || event.ctrlKey || event.altKey || event.shiftKey) return
    const count = options.length
    if (event.key === 'Escape' && back) void navigate(back.to)
    else if (event.key === 'ArrowDown' && count > 0) focusOption((current + 1) % count)
    else if (event.key === 'ArrowUp' && count > 0) focusOption((current - 1 + count) % count)
    // A link in focus opens by itself, the way back included.
    else if (event.key === 'Enter' && count > 0 && !(document.activeElement instanceof HTMLAnchorElement))
      void navigate(options[current].to)
    else return
    // Or an arrow key would scroll the page as well.
    event.preventDefault()
  })

  useEffect(() => {
    // On the window, so the keys work after a click on blank space has taken the focus.
    const listener = (event: KeyboardEvent) => onKeyDown(event)
    window.addEventListener('keydown', listener)
    return () => window.removeEventListener('keydown', listener)
  }, [])

  return (
    <Screen title={title} back={back}>
      {options.length === 0 ? (
        <p className="py-1">{emptyText}</p>
      ) : (
        <ul ref={list} className="flex flex-col items-start">
          {options.map(({ to, label }, index) => (
            <li key={to}>
              <Link
                to={to}
                onFocus={() => setCurrent(index)}
                // Not `onMouseEnter`: that also fires when a list opens or scrolls under a mouse
                // at rest, and would take the arrow from where the keys put it.
                onMouseMove={(event) => event.currentTarget.focus()}
                className={`flex gap-3 py-1 outline-none ${index === current ? 'text-accent' : ''}`}
              >
                <span aria-hidden="true" className={index === current ? '' : 'invisible'}>
                  &gt;
                </span>
                <span>{label}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Screen>
  )
}
