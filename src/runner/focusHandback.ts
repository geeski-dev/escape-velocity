/**
 * Gives keyboard focus back to the page once a Run's tests are over, or can't start because the
 * file threw while loading, and keeps their sandbox from taking it again (spec, "Focus during a
 * Run"). To the page, focus anywhere in a sandbox is focus
 * on its iframe.
 */

/** The element that has focus. Null when none has: `document.activeElement` is then the body. */
export function focusedElement(): HTMLElement | null {
  const { activeElement } = document
  return activeElement instanceof HTMLElement && activeElement !== document.body
    ? activeElement
    : null
}

export const hasFocus = (iframe: HTMLIFrameElement) => document.activeElement === iframe

/** Gives focus to `place`, without scrolling to it. Does nothing if it has left the page. */
export const focusOn = (place: HTMLElement | null) => place?.focus({ preventScroll: true })

/**
 * Takes focus from the iframe if it has it, giving it to `place`, and from then on keeps the
 * iframe from having it. What runs in the iframe goes on, but is no longer drawn. Returns the
 * function that stops watching the iframe.
 */
export function lockOutOfFocus(iframe: HTMLIFrameElement, place: HTMLElement | null): () => void {
  const handBackTo = (owner: HTMLElement | null) => {
    if (!hasFocus(iframe)) return
    if (owner) focusOn(owner)
    else iframe.blur()
  }
  handBackTo(place)

  // Nothing in an iframe that isn't drawn can be focused. Its window still can, by a script's
  // `window.focus()`, so the rest of this gives that back at once. `inert` and
  // `visibility: hidden` stop neither (measured Dec 26 2026, the spec).
  iframe.style.display = 'none'

  /** The element that focus is leaving now. */
  let leaving: HTMLElement | null = null
  const onFocusOut = ({ target }: FocusEvent) => {
    const left = target instanceof HTMLElement ? target : null
    leaving = left
    // Forgotten after this task. When an iframe takes focus, the window's `blur` comes in the same
    // one (measured Dec 31 2026, Chromium). Later, the element is only where focus once was.
    setTimeout(() => {
      if (leaving === left) leaving = null
    })
  }
  const onWindowBlur = () => {
    const owner = leaving
    // In a task of its own. Given back in this one, the element looks focused but no key reaches
    // it: the browser still sends them to the iframe (measured Dec 31 2026, Chromium).
    if (hasFocus(iframe)) setTimeout(() => handBackTo(owner))
  }
  window.addEventListener('focusout', onFocusOut)
  window.addEventListener('blur', onWindowBlur)
  return () => {
    window.removeEventListener('focusout', onFocusOut)
    window.removeEventListener('blur', onWindowBlur)
  }
}
