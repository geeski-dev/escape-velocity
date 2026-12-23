/** Wrong: no debouncing at all. Every call runs `fn` at once, so `wait` and `options` go unread. */
export function debounce<F extends (...args: any[]) => any>(fn: F) {
  function debounced(this: ThisParameterType<F>, ...args: Parameters<F>): void {
    fn.apply(this, args)
  }

  debounced.cancel = () => {}

  debounced.flush = () => {}

  return debounced
}
