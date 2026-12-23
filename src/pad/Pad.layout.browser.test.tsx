import { beforeEach, describe, expect, it } from 'vitest'
import { page, type Locator } from 'vitest/browser'
import {
  consoleLines,
  consolePanel,
  editorPanel,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  setUpPadTests,
  status,
  testOutputPanel,
  testRows,
} from './testHelpers'

// Where the pad's panels sit and how wide they are. In its own file, apart from what a Run shows.

setUpPadTests()

describe('the three columns', () => {
  const box = (part: Locator) => part.element().getBoundingClientRect()

  /** Everything in a part of the pad that is wider than the room it has. */
  const tooWide = (part: Locator) =>
    Array.from(part.element().querySelectorAll('*')).filter(
      (element) => element.scrollWidth > element.clientWidth,
    )

  describe('at 1,000 px wide, with DevTools open beside the pad', () => {
    beforeEach(() => page.viewport(1000, 800))

    it('has no horizontal scroll and shows the problem panel, editor, test output panel and console', async () => {
      await padWithEditor()

      expect(window.innerWidth).toBe(1000)
      const { scrollWidth, clientWidth } = document.documentElement
      expect(scrollWidth).toBe(clientWidth)
      for (const part of [problemPanel(), editorPanel(), testOutputPanel(), consolePanel()]) {
        await expect.element(part).toBeVisible()
        const { left, right, top, bottom } = box(part)
        expect(left).toBeGreaterThanOrEqual(0)
        expect(right).toBeLessThanOrEqual(window.innerWidth)
        expect(top).toBeGreaterThanOrEqual(0)
        expect(bottom).toBeLessThanOrEqual(window.innerHeight)
      }
    })

    it('has the problem panel, then the editor, then the console above the test output panel', async () => {
      await padWithEditor()

      expect(box(problemPanel()).right).toBeLessThan(box(editorPanel()).left)
      expect(box(editorPanel()).right).toBeLessThan(box(consolePanel()).left)
      expect(box(consolePanel()).bottom).toBeLessThan(box(testOutputPanel()).top)
      expect(box(consolePanel()).left).toBe(box(testOutputPanel()).left)
      expect(box(consolePanel()).width).toBe(box(testOutputPanel()).width)
    })

    it('keeps the editor the widest, with the other two columns at their minimums or more', async () => {
      await padWithEditor()

      const [problem, editor, right] = [problemPanel(), editorPanel(), testOutputPanel()].map(
        (part) => box(part).width,
      )
      expect(problem).toBeGreaterThanOrEqual(220)
      expect(right).toBeGreaterThanOrEqual(280)
      expect(editor).toBeGreaterThan(problem)
      expect(editor).toBeGreaterThan(right)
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
