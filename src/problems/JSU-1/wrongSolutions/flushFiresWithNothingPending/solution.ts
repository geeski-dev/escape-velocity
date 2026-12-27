/** Wrong: `flush()` runs `fn` without checking that a call is pending. */
export function debounce<F extends (...args: any[]) => any>(
  fn: F,
  wait: number,
  options?: { leading?: boolean; trailing?: boolean },
) {
  const { leading = false, trailing = true } = options ?? {}
  /** Set for as long as a burst lasts. */
  let timer: ReturnType<typeof setTimeout> | undefined
  let pending: { self: ThisParameterType<F>; args: Parameters<F> } | undefined

  function endBurst() {
    clearTimeout(timer)
    timer = undefined
  }

  function firePending() {
    endBurst()
    const { self, args } = pending ?? {}
    // Forgotten first, so a call that `fn` itself makes is not lost.
    pending = undefined
    fn.apply(self, args ?? [])
  }

  function debounced(this: ThisParameterType<F>, ...args: Parameters<F>): void {
    const startsBurst = timer === undefined
    clearTimeout(timer)
    timer = setTimeout(() => (pending ? firePending() : endBurst()), wait)

    if (leading && startsBurst) fn.apply(this, args)
    else if (trailing) pending = { self: this, args }
  }

  debounced.cancel = () => {
    endBurst()
    pending = undefined
  }

  debounced.flush = () => {
    firePending()
  }

  return debounced
}
