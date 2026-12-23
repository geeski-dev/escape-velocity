/** Wrong: the wrapper is an arrow function, so the `this` of a call is lost. */
export function debounce<F extends (...args: any[]) => any>(
  fn: F,
  wait: number,
  options?: { leading?: boolean; trailing?: boolean },
) {
  const { leading = false, trailing = true } = options ?? {}
  /** Set for as long as a burst lasts. */
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: { args: Parameters<F> } | undefined

  function endBurst() {
    clearTimeout(timer)
    timer = undefined
  }

  function firePending() {
    endBurst()
    if (!pending) return
    const { args } = pending
    // Forgotten first, so a call that `fn` itself makes is not lost.
    pending = undefined
    fn(...args)
  }

  const debounced = (...args: Parameters<F>): void => {
    const startsBurst = timer === undefined
    clearTimeout(timer)
    timer = setTimeout(firePending, wait)

    if (leading && startsBurst) fn(...args)
    else if (trailing) pending = { args }
  }

  debounced.cancel = () => {
    endBurst()
    pending = undefined
  }

  debounced.flush = () => {
    if (pending) firePending()
  }

  return debounced
}
