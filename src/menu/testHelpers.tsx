/** What the menu's and the routes' tests share. Nothing in the app imports this. */
import type { ReactNode } from 'react'
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { MemoryRouter, type NavigateFunction } from 'react-router'
import { page } from 'vitest/browser'
import { RouterProbe } from './RouterProbe'

let root: Root | undefined
let container: HTMLElement | undefined
let path = ''
let navigate: NavigateFunction | undefined

const onLocation = (newPath: string, newNavigate: NavigateFunction) => {
  path = newPath
  navigate = newNavigate
}

/**
 * Mounts a screen in a router of its own, at a path. The router keeps its path in memory,
 * so a test never changes the address of the page the tests run in.
 */
export function mountAt(start: string, screen: ReactNode) {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  flushSync(() =>
    root?.render(
      // No transitions: a navigation has rendered by the time the call that made it returns.
      <MemoryRouter initialEntries={[start]} useTransitions={false}>
        {screen}
        <RouterProbe onLocation={onLocation} />
      </MemoryRouter>,
    ),
  )
}

export function unmountScreen() {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
}

/** Everything the mounted screen says. */
export const screenText = () => container?.textContent ?? ''

/** The path the router is at. */
export const currentPath = () => path

/** Goes straight to a path, as the browser's Back and Forward buttons can. */
export const goTo = (to: string) => flushSync(() => void navigate?.(to))

/** An option of the menu, by all that it says. */
export const option = (name: string) => page.getByRole('listitem').getByRole('link', { name })

const options = () => page.getByRole('listitem').getByRole('link').elements()

const arrowOf = (link: Element) => link.querySelector('[aria-hidden="true"]')

/** What an option says to a screen reader, which is told nothing of the arrow. */
function labelOf(link: Element) {
  const copy = link.cloneNode(true) as Element
  arrowOf(copy)?.remove()
  return copy.textContent.trim()
}

/** What each option of the menu says, in order. */
export const optionLabels = () => options().map(labelOf)

/** The options whose arrow shows, by what each says. One at most, if the menu is right. */
export const pointedAt = () =>
  options()
    .filter((link) => arrowOf(link)?.checkVisibility({ visibilityProperty: true }))
    .map(labelOf)
