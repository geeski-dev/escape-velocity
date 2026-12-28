import { beforeEach, describe, expect, it } from 'vitest'
import { page, type Locator } from 'vitest/browser'
import { pollRun } from '../runner/testHelpers'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import {
  ALL_PASSED,
  box,
  columns,
  consoleLines,
  consolePanel,
  debugButton,
  editorPanel,
  editorText,
  mountedEditor,
  padContainer,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  runButton,
  setUpPadTests,
  status,
  stopButton,
  testOutputPanel,
  testRows,
} from './testHelpers'

// Where the pad's panels sit and how big they are. In its own file, apart from what a Run shows.
// The pad fills the window in these tests, so the window's width is the pad's.

setUpPadTests()

/** Everything in a part of the pad that is wider than the room it has. */
const tooWide = (part: Locator) =>
  Array.from(part.element().querySelectorAll('*')).filter(
    (element) => element.scrollWidth > element.clientWidth,
  )

/** The pad's own width, which is what its layout follows. */
const padWidth = () => box(page.getByRole('main')).width

/** The page has no horizontal scroll, and all four panels are visible and inside the window. */
async function expectEveryPanelInView() {
  const { scrollWidth, clientWidth } = document.documentElement
  expect(scrollWidth).toBe(clientWidth)
  for (const part of [problemPanel(), editorPanel(), consolePanel(), testOutputPanel()]) {
    await expect.element(part).toBeVisible()
    const { left, right, top, bottom } = box(part)
    expect(left).toBeGreaterThanOrEqual(0)
    expect(right).toBeLessThanOrEqual(window.innerWidth)
    expect(top).toBeGreaterThanOrEqual(0)
    expect(bottom).toBeLessThanOrEqual(window.innerHeight)
  }
}

/** The narrow layout: the problem panel, then the editor, the console and the test output panel in one stack. */
function expectTwoColumns() {
  const [editor, console, testOutput] = [editorPanel(), consolePanel(), testOutputPanel()].map(box)
  expect(box(problemPanel()).right).toBeLessThan(editor.left)
  expect(editor.bottom).toBeLessThan(console.top)
  expect(console.bottom).toBeLessThan(testOutput.top)
  for (const stacked of [console, testOutput]) {
    expect(stacked.left).toBe(editor.left)
    expect(stacked.width).toBe(editor.width)
  }
}

/** The wide layout: the problem panel, then the editor, then the console above the test output panel. */
function expectThreeColumns() {
  expect(box(problemPanel()).right).toBeLessThan(box(editorPanel()).left)
  expect(box(editorPanel()).right).toBeLessThan(box(consolePanel()).left)
  expect(box(consolePanel()).bottom).toBeLessThan(box(testOutputPanel()).top)
  expect(box(consolePanel()).left).toBe(box(testOutputPanel()).left)
  expect(box(consolePanel()).width).toBe(box(testOutputPanel()).width)
}

describe('the narrow layout', () => {
  describe('at 1,000 px wide, with DevTools open beside the pad', () => {
    beforeEach(() => page.viewport(1000, 800))

    it('has two columns with every panel in view, and an editor at least 700 px wide', async () => {
      await padWithEditor()

      expect(window.innerWidth).toBe(1000)
      await expectEveryPanelInView()
      expectTwoColumns()
      expect(box(editorPanel()).width).toBeGreaterThanOrEqual(700)
    })

    it('keeps the problem panel at its 220 px minimum', async () => {
      await padWithEditor()

      // 22% of the room would be about 215 px.
      expect(box(problemPanel()).width).toBe(220)
    })

    it('gives the editor about 60% of the right column’s height, and the console and the test output panel about 20% each', async () => {
      await padWithEditor()

      const columnHeight = box(testOutputPanel()).bottom - box(editorPanel()).top
      const share = (part: Locator) => box(part).height / columnHeight
      for (const part of [consolePanel(), testOutputPanel()]) {
        expect(share(part)).toBeGreaterThan(0.19)
        expect(share(part)).toBeLessThan(0.21)
      }
      // What the other two leave, less the gaps between the three.
      expect(share(editorPanel())).toBeGreaterThan(0.55)
      expect(share(editorPanel())).toBeLessThan(0.61)
    })

    it('wraps long text in the problem panel, the test output panel and the console', async () => {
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
      // A panel that grew to fit its text would have nothing too wide in it, and would
      // push the page wider than the window.
      expect(document.documentElement.scrollWidth).toBe(document.documentElement.clientWidth)
      for (const part of [problemPanel(), testOutputPanel(), consolePanel()]) {
        expect(tooWide(part)).toEqual([])
      }
    })

    it('puts Debug, and Stop during a Debug Run, in the top row with Run, above the panels', async () => {
      await padWithCode(referenceSolution)

      press('Debug')
      await expect.element(stopButton()).toBeVisible()

      const run = box(runButton())
      for (const button of [debugButton(), stopButton()]) {
        expect(box(button).top).toBe(run.top)
        expect(box(button).left).toBeGreaterThan(run.right)
        expect(box(button).bottom).toBeLessThan(box(problemPanel()).top)
      }
      await expectEveryPanelInView()
    })
  })

  describe('at 1,182 px wide, a split screen with the browser’s tab sidebar open', () => {
    beforeEach(() => page.viewport(1182, 800))

    it('has two columns with every panel in view', async () => {
      await padWithEditor()

      expect(window.innerWidth).toBe(1182)
      await expectEveryPanelInView()
      expectTwoColumns()
    })

    it('gives the problem panel about 22% of the width', async () => {
      await padWithEditor()

      // A share of the columns' own row, which is narrower than the window by the pad's padding.
      const columnsWidth = box(editorPanel()).right - box(problemPanel()).left
      const share = box(problemPanel()).width / columnsWidth
      expect(share).toBeGreaterThan(0.21)
      expect(share).toBeLessThan(0.23)
    })
  })
})

describe('the wide layout', () => {
  it('has three columns with every panel in view at 1,280 px wide', async () => {
    await padWithEditor()

    expect(window.innerWidth).toBe(1280)
    await expectEveryPanelInView()
    expectThreeColumns()
  })

  it('keeps the editor the widest', async () => {
    await padWithEditor()

    const [problem, editor, right] = [problemPanel(), editorPanel(), consolePanel()].map(
      (part) => box(part).width,
    )
    expect(editor).toBeGreaterThan(problem)
    expect(editor).toBeGreaterThan(right)
  })

  it('gives the problem panel about 22% of the width in a wide window and the right column about 30%', async () => {
    await page.viewport(1600, 800)
    await padWithEditor()

    // The widths are shares of the columns' own row, from the first one's left edge to the
    // last one's right edge. That is narrower than the window by the pad's padding.
    const columnsWidth = box(testOutputPanel()).right - box(problemPanel()).left
    const share = (part: Locator) => box(part).width / columnsWidth
    expect(share(problemPanel())).toBeGreaterThan(0.21)
    expect(share(problemPanel())).toBeLessThan(0.23)
    expect(share(testOutputPanel())).toBeGreaterThan(0.29)
    expect(share(testOutputPanel())).toBeLessThan(0.31)
    expect(share(editorPanel())).toBeGreaterThan(share(testOutputPanel()))
  })
})

describe('a pad narrower than its window', () => {
  it('has the narrow layout in a box 1,000 px wide, though the window is 1,600 px wide', async () => {
    await page.viewport(1600, 800)
    await padWithEditor()
    // Filling the window, it has the wide layout.
    expectThreeColumns()

    // As if something sat beside the pad.
    padContainer().style.width = '1000px'

    expect(window.innerWidth).toBe(1600)
    expect(padWidth()).toBe(1000)
    await expectEveryPanelInView()
    expectTwoColumns()
    expect(box(editorPanel()).width).toBeGreaterThanOrEqual(700)
  })
})

describe('the width where one layout becomes the other', () => {
  it('has the narrow layout when the pad is 1,199 px wide', async () => {
    await page.viewport(1199, 800)
    await padWithEditor()

    expect(padWidth()).toBe(1199)
    expectTwoColumns()
  })

  it('has the wide layout when the pad is 1,200 px wide', async () => {
    await page.viewport(1200, 800)
    await padWithEditor()

    expect(padWidth()).toBe(1200)
    expectThreeColumns()
  })
})

describe('the page around the pad', () => {
  // The four sizes the test sandbox's placement is checked at. It is scaled by the window's
  // size, a scrollbar's included, so with one here it would be too large to fit.
  it.each([
    [1280, 800],
    [1182, 800],
    [900, 600],
    [1700, 1000],
  ])('has no scrollbar in a %i by %i window', async (width, height) => {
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

describe('a change of layout', () => {
  it('keeps the typed code in the same editor, and Run uses it', async () => {
    // The code is nowhere but the editor. A second editor would open with the starter.
    const typed = `${referenceSolution}\nconsole.log('typed before the layout changed')`
    await padWithCode(typed)
    const editor = mountedEditor()
    expect(columns()).toBe(3)

    for (const [width, expected] of [
      [1182, 2],
      [1280, 3],
    ]) {
      await page.viewport(width, 800)

      await expect.poll(columns).toBe(expected)
      expect(mountedEditor()).toBe(editor)
      expect(editorText()).toBe(typed)
      press('Run')
      await pollRun(consoleLines).toEqual(['typed before the layout changed'])
      await pollRun(testRows).toEqual(ALL_PASSED)
    }
  })
})
