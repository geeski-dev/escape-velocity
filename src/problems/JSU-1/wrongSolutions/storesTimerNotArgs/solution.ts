/** Wrong: only the timer holds the arguments and `this`, so `flush()` has none to pass on. */
export function debounce<F extends (...args: any[]) => any>(
  fn: F,
  wait: number,
  options?: { leading?: boolean; trailing?: boolean },
) {
  const { leading = false, trailing = true } = options ?? {}
  /** Set for as long as a burst lasts. */
  let timer: ReturnType<typeof setTimeout> | undefined
  let isPending = false

  function endBurst() {
    clearTimeout(timer)
    timer = undefined
  }

  function firePending(self?: ThisParameterType<F>, args?: Parameters<F>) {
    endBurst()
    if (!isPending) return
    // Forgotten first, so a call that `fn` itself makes is not lost.
    isPending = false
    fn.apply(self, args ?? [])
  }

  function debounced(this: ThisParameterType<F>, ...args: Parameters<F>): void {
    const startsBurst = timer === undefined
    clearTimeout(timer)
    timer = setTimeout(() => firePending(this, args), wait)

    if (leading && startsBurst) fn.apply(this, args)
    else if (trailing) isPending = true
  }

  debounced.cancel = () => {
    endBurst()
    isPending = false
  }

  debounced.flush = () => {
    if (isPending) firePending()
  }

  return debounced
}
