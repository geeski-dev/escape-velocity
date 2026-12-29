import { expect, test } from 'pad:test'

/** Starts a test on an empty page, bare of the browser's own margins. */
function emptyPage(): HTMLElement {
  document.body.style.margin = '0'
  document.body.replaceChildren()
  return document.body
}

/** Adds an element, styled by script: the sandbox's policy blocks styles written in markup. */
function add(parent: HTMLElement, tag: string, style: Partial<CSSStyleDeclaration> = {}) {
  const element = document.createElement(tag)
  Object.assign(element.style, style)
  parent.append(element)
  return element
}

/** What a test needs of an observer's entry, in the sandbox's own pixels. */
function seen({ isIntersecting, intersectionRatio, boundingClientRect }: IntersectionObserverEntry) {
  const { x, y, width, height } = boundingClientRect
  return { isIntersecting, intersectionRatio, box: [x, y, width, height] }
}

/** The target's entry before the scroll and the one after it. */
async function entriesAround(scroll: () => void, target: Element, root?: Element) {
  let hear: (entry: IntersectionObserverEntry) => void = () => {}
  const nextEntry = () => new Promise<IntersectionObserverEntry>((resolve) => (hear = resolve))
  const observer = new IntersectionObserver((entries) => hear(entries.at(-1)!), { root })

  const first = nextEntry()
  observer.observe(target)
  const before = seen(await first)

  const second = nextEntry()
  scroll()
  const after = seen(await second)

  observer.disconnect()
  return { before, after }
}

test('focus() focuses an element, and its focus event is trusted', () => {
  const input = add(emptyPage(), 'input')
  const trusted: boolean[] = []
  input.addEventListener('focus', (event) => trusted.push(event.isTrusted))

  input.focus()

  expect(document.activeElement === input, 'the element was not focused').to.equal(true)
  expect(trusted, 'its focus events were not one trusted event').to.deep.equal([true])
})

test('an element that fills the window is 1280 by 800', () => {
  const element = add(emptyPage(), 'div', { width: '100vw', height: '100vh' })
  const { width, height } = element.getBoundingClientRect()

  expect([width, height]).to.deep.equal([1280, 800])
})

test('animation frames fire', async () => {
  const first = await new Promise<number>(requestAnimationFrame)
  const second = await new Promise<number>(requestAnimationFrame)

  // Chromium on Linux can give two frames in a row the same timestamp when the machine is busy.
  expect(second, 'the second frame came before the first').to.be.at.least(first)
})

test('an observer with a root reports an element scrolled into it', async () => {
  const root = add(emptyPage(), 'div', { width: '300px', height: '200px', overflow: 'auto' })
  add(root, 'div', { height: '1000px' })
  const target = add(root, 'div', { height: '50px' })

  const { before, after } = await entriesAround(() => root.scrollTo(0, 850), target, root)

  expect(before.isIntersecting, 'it was in view before the scroll').to.equal(false)
  expect(after).to.deep.equal({
    isIntersecting: true,
    intersectionRatio: 1,
    box: [0, 150, 300, 50],
  })
})

// The target ends in the window's bottom right corner, the first part a smaller browser window
// would cut off: with no root, an observer measures against the browser window itself.
test('an observer with no root reports an element scrolled into the window', async () => {
  const tall = add(emptyPage(), 'div', { position: 'relative', height: '3000px' })
  const target = add(tall, 'div', {
    position: 'absolute',
    top: '2000px',
    right: '0',
    width: '200px',
    height: '50px',
  })

  const { before, after } = await entriesAround(() => window.scrollTo(0, 1250), target)

  expect(before.isIntersecting, 'it was in view before the scroll').to.equal(false)
  expect(after).to.deep.equal({
    isIntersecting: true,
    intersectionRatio: 1,
    box: [1080, 750, 200, 50],
  })
})
