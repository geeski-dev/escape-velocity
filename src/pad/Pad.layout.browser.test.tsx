import { describe, expect, it } from 'vitest'
import { page, type Locator } from 'vitest/browser'
import { PLACEMENT_WINDOW_SIZES, pollRun } from '../runner/testHelpers'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import {
  ALL_PASSED,
  bottomPanel,
  box,
  consoleLines,
  consolePanel,
  debugButton,
  editorPanel,
  editorText,
  mountedEditor,
  openTab,
  padContainer,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  runButton,
  setUpPadTests,
  sidePanel,
  status,
  stopButton,
  testOutputPanel,
  testRows,
} from './testHelpers'

// Where the pad's panels sit and how big they are. In its own file, apart from what a Run shows.
// The pad fills the window in these tests, so the window's width is the pad's.

setUpPadTests()

/**
 * Everything in a part of the pad that is wider than the room it has. A panel's title is left out:
 * only a screen reader gets it, so it has no room of its own.
 */
const tooWide = (part: Locator) =>
  Array.from(part.element().querySelectorAll('*:not(.sr-only)')).filter(
    (element) => element.scrollWidth > element.clientWidth,
  )

function expectNoHorizontalScroll() {
  const { scrollWidth, clientWidth } = document.documentElement
  expect(scrollWidth).toBe(clientWidth)
}

/** The page has no horizontal scroll, and all three panels are visible and inside the window. */
async function expectEveryPanelInView() {
  expectNoHorizontalScroll()
  for (const part of [sidePanel(), editorPanel(), bottomPanel()]) {
    await expect.element(part).toBeVisible()
    const { left, right, top, bottom } = box(part)
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(window.innerWidth)
    expect(top).toBeGreaterThanOrEqual(0)
    expect(bottom).toBeLessThanOrEqual(window.innerHeight)
  }
}

/** The one layout: the side panel, then the editor, and the bottom panel under both, as wide as the two. */
function expectTheLayout() {
  const [side, editor, bottom] = [sidePanel(), editorPanel(), bottomPanel()].map(box)
  expect(side.right).toBeLessThan(editor.left)
  expect(side.top).toBe(editor.top)
  expect(side.bottom).toBe(editor.bottom)
  expect(editor.bottom).toBeLessThan(bottom.top)
  expect(bottom.left).toBe(side.left)
  expect(bottom.right).toBeCloseTo(editor.right, 1)
}

describe.each([
  [1182, 'a split screen with the browser’s tab sidebar open'],
  [1280, 'a small laptop'],
])('at %i px wide, %s', (width) => {
  it('has every panel in view, with the side panel open and collapsed', async () => {
    await page.viewport(width, 800)
    await padWithEditor()

    expect(window.innerWidth).toBe(width)
    await expectEveryPanelInView()
    expectTheLayout()

    press('Collapse side panel')

    await expectEveryPanelInView()
    expectTheLayout()
  })

  it('gives the editor most of the width and most of the height', async () => {
    await page.viewport(width, 800)
    await padWithEditor()

    const { width: editorWidth, height: editorHeight } = box(editorPanel())
    expect(editorWidth).toBeGreaterThan(width * 0.65)
    expect(editorHeight).toBeGreaterThan(800 * 0.55)
  })
})

describe('at 1,000 px wide, with DevTools open beside the pad', () => {
  it('has every panel in view, and an editor at least 700 px wide', async () => {
    await page.viewport(1000, 800)
    await padWithEditor()

    await expectEveryPanelInView()
    expectTheLayout()
    expect(box(editorPanel()).width).toBeGreaterThanOrEqual(700)
  })

  it('wraps long text in the problem, the test output and the console', async () => {
    await page.viewport(1000, 800)
    const unbroken = 'x'.repeat(400)
    await padWithCode(`
      console.log('${unbroken}')
      export function debounce() {
        console.log('${unbroken}')
        throw new Error('${unbroken}')
      }
    `)

    press('Run')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(consoleLines()).toContain(unbroken)
    expect(testRows()[0]).toContain(`Error: ${unbroken}`)
    for (const [title, part] of [
      ['Problem', problemPanel()],
      ['Test output', testOutputPanel()],
      ['Console', consolePanel()],
    ] as const) {
      // Only an open tab's content has a size to measure.
      openTab(title)
      await expect.element(part).toBeVisible()
      // A panel that grew to fit its text would have nothing too wide in it, and would
      // push the page wider than the window.
      expectNoHorizontalScroll()
      expect(tooWide(part)).toEqual([])
    }
  })
})

describe('the top row', () => {
  it('has Run, Debug, Stop and the status at the left, above the panels, in a narrow pad too', async () => {
    await page.viewport(1000, 800)
    await padWithCode(referenceSolution)

    press('Debug')
    await expect.element(stopButton()).toBeVisible()

    const inOrder = [runButton(), debugButton(), stopButton(), status()].map(box)
    expect(inOrder[0].left).toBe(box(sidePanel()).left)
    inOrder.slice(1).forEach((part, index) => {
      // Beside the one before it, not at the other end of the row.
      const gap = part.left - inOrder[index].right
      expect(gap).toBeGreaterThan(0)
      expect(gap).toBeLessThan(20)
    })
    for (const { bottom } of inOrder) expect(bottom).toBeLessThan(box(sidePanel()).top)
    await expectEveryPanelInView()
  })
})

describe('the side panel’s width', () => {
  it.each([
    [1000, 240],
    [1199, 240],
    [1200, 320],
    [1600, 320],
  ])('in a pad %i px wide is %i px, in the same layout', async (padWidth, sideWidth) => {
    await page.viewport(padWidth, 800)
    await padWithEditor()

    expect(box(sidePanel()).width).toBe(sideWidth)
    expectTheLayout()
  })

  it('follows the pad’s width and not the window’s', async () => {
    await page.viewport(1600, 800)
    await padWithEditor()
    expect(box(sidePanel()).width).toBe(320)

    // As if something sat beside the pad.
    padContainer().style.width = '1000px'

    expect(window.innerWidth).toBe(1600)
    expect(box(page.getByRole('main')).width).toBe(1000)
    expect(box(sidePanel()).width).toBe(240)
    await expectEveryPanelInView()
    expectTheLayout()
    expect(box(editorPanel()).width).toBeGreaterThanOrEqual(700)
  })
})

describe('the page around the pad', () => {
  // The sizes the test sandbox's placement is checked at. It is scaled by the window's size, a
  // scrollbar's included, so with one here it would be too large to fit.
  it.each(PLACEMENT_WINDOW_SIZES)('has no scrollbar in a %i by %i window', async (width, height) => {
    await page.viewport(width, height)
    await padWithEditor()

    const { clientWidth, clientHeight } = document.documentElement
    expect([clientWidth, clientHeight]).toEqual([width, height])
  })

  it("is the pad's own colour where the pad leaves the window's top edge uncovered", async () => {
    await padWithEditor()

    const colourOf = (element: Element) => getComputedStyle(element).backgroundColor
    expect(colourOf(document.documentElement)).toBe(colourOf(page.getByRole('main').element()))
  })
})

describe('a change of width', () => {
  it('keeps the typed code in the same editor, and Run uses it', async () => {
    // The code is nowhere but the editor. A second editor would open with the starter.
    const typed = `${referenceSolution}\nconsole.log('typed before the width changed')`
    await padWithCode(typed)
    const editor = mountedEditor()
    expect(box(sidePanel()).width).toBe(320)

    for (const [width, sideWidth] of [
      [1182, 240],
      [1280, 320],
    ]) {
      await page.viewport(width, 800)

      await expect.poll(() => box(sidePanel()).width).toBe(sideWidth)
      expect(mountedEditor()).toBe(editor)
      expect(editorText()).toBe(typed)
      press('Run')
      await pollRun(consoleLines).toEqual(['typed before the width changed'])
      await pollRun(testRows).toEqual(ALL_PASSED)
    }
  })
})
