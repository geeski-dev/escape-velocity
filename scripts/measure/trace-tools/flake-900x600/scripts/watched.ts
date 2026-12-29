/** Prepended to the real hidden test, unchanged below it. Passive: it adds no frames and no observers. */
export const WATCH = `
const __abs = () => performance.timeOrigin + performance.now()
const __say = (kind: string, more: object = {}) => console.log('@@' + JSON.stringify({ kind, t: __abs(), w: innerWidth, h: innerHeight, vis: document.visibilityState, ...more }))
;{
  const Real = window.IntersectionObserver
  let n = 0
  window.IntersectionObserver = class extends Real {
    constructor(cb: IntersectionObserverCallback, options: IntersectionObserverInit) {
      const id = ++n, rootless = !options?.root
      super((entries, self) => {
        for (const e of entries) __say('entry', { id, rootless, is: e.isIntersecting, ratio: e.intersectionRatio, box: [e.boundingClientRect.x, e.boundingClientRect.y], hit: [e.intersectionRect.width, e.intersectionRect.height], rb: e.rootBounds && [e.rootBounds.width, e.rootBounds.height], et: performance.timeOrigin + e.time })
        cb(entries, self)
      }, options)
      __say('create', { id, rootless })
    }
  }
  const realScroll = window.scrollTo.bind(window) as (x: number, y: number) => void
  window.scrollTo = ((x: number, y: number) => { realScroll(x, y); __say('scrolled', { y: scrollY }) }) as typeof window.scrollTo
}
`
