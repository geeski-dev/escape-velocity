import { beforeEach, describe, expect, it } from 'vitest'
import { page, type Locator } from 'vitest/browser'
import referenceSolution from '../problems/JSU-1/solution.ts?raw'
import {
  ALL_PASSED,
  consoleEntries,
  consoleLines,
  consolePanel,
  editorPanel,
  editorText,
  mountedEditor,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  setUpPadTests,
  status,
  testOutputLine,
  testOutputPanel,
  testRows,
  themeColour,
} from './testHelpers'

// The collapse buttons of the narrow layout. The pad fills the window in these tests, so the
// window's width is the pad's.

setUpPadTests()

const box = (part: Locator) => part.element().getBoundingClientRect()

/** The collapse and expand buttons the pad shows, by name, in the order shown. */
const toggles = () =>
  page
    .getByRole('button', { name: /^(Collapse|Expand) / })
    .elements()
    .map((button) => button.getAttribute('aria-label'))

const toggle = (name: string) => page.getByRole('button', { name, exact: true })

/** The size Monaco has laid its editor out at, which is not its panel's until it measures again. */
const editorLayout = () => mountedEditor().getLayoutInfo()

/** Waits until Monaco has measured its panel as it is now: the panel's box, less its border and header. */
async function editorFitsItsPanel() {
  const offBy = () => {
    const { width, height } = box(editorPanel())
    const header = editorPanel().getByRole('heading').element().parentElement!
    return [
      editorLayout().width - (width - 2),
      editorLayout().height - (height - 2 - header.getBoundingClientRect().height),
    ].map(Math.abs)
  }
  await expect.poll(() => Math.max(...offBy())).toBeLessThan(1)
}

/** Found by its text, which a hidden element still has. A role would not find it once hidden. */
const problemTitle = () =>
  problemPanel().getByText('Debounce with cancel and flush', { exact: true })

/** Does not compile: the tests do not run, and the console holds one error. */
const BROKEN = 'const broken = = 2'

describe('in the narrow layout', () => {
  beforeEach(() => page.viewport(1182, 800))

  it('the problem panel, the console and the test output panel can be collapsed, and the editor cannot', async () => {
    await padWithEditor()

    expect(toggles()).toEqual(['Collapse Problem', 'Collapse Console', 'Collapse Test output'])
  })

  describe('the problem panel', () => {
    it('collapses to a thin strip at the left, and the editor takes the width', async () => {
      await padWithEditor()
      const problemWidth = box(problemPanel()).width
      const editorWidth = box(editorPanel()).width
      await editorFitsItsPanel()
      const laidOutWidth = editorLayout().width
      expect(toggle('Collapse Problem').element()).toHaveAttribute('aria-expanded', 'true')

      press('Collapse Problem')

      const stripWidth = box(problemPanel()).width
      expect(stripWidth).toBeLessThan(50)
      expect(box(problemPanel()).left).toBe(12)
      await expect.element(problemTitle()).not.toBeVisible()
      expect(box(editorPanel()).width).toBeCloseTo(editorWidth + problemWidth - stripWidth, 1)
      // Monaco has measured its box again, and not just been given a wider one.
      await editorFitsItsPanel()
      expect(editorLayout().width).toBeGreaterThan(laidOutWidth + 200)
      expect(toggles()).toContain('Expand Problem')
      expect(toggles()).not.toContain('Collapse Problem')
      expect(problemPanel().getByRole('button').element()).toBe(toggle('Expand Problem').element())
      expect(toggle('Expand Problem').element()).toHaveAttribute('aria-expanded', 'false')
    })

    it('comes back at its width when expanded', async () => {
      await padWithEditor()
      const problemWidth = box(problemPanel()).width
      const editorWidth = box(editorPanel()).width
      await editorFitsItsPanel()
      const laidOutWidth = editorLayout().width
      press('Collapse Problem')
      await editorFitsItsPanel()

      press('Expand Problem')

      expect(box(problemPanel()).width).toBe(problemWidth)
      expect(box(editorPanel()).width).toBe(editorWidth)
      await expect.element(problemTitle()).toBeVisible()
      await editorFitsItsPanel()
      expect(editorLayout().width).toBe(laidOutWidth)
      expect(toggle('Collapse Problem').element()).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe.each([
    ['Console', consolePanel, testOutputPanel],
    ['Test output', testOutputPanel, consolePanel],
  ])('the %s panel', (title, panel, otherPanel) => {
    it('collapses to its header, and the editor takes the height', async () => {
      await padWithEditor()
      const height = box(panel()).height
      const editorHeight = box(editorPanel()).height
      const otherHeight = box(otherPanel()).height
      await editorFitsItsPanel()
      const laidOutHeight = editorLayout().height
      expect(toggle(`Collapse ${title}`).element()).toHaveAttribute('aria-expanded', 'true')

      press(`Collapse ${title}`)

      const headerHeight = box(panel()).height
      expect(headerHeight).toBeLessThan(40)
      await expect.element(panel().getByRole('heading', { name: title })).toBeVisible()
      expect(box(editorPanel()).height).toBeCloseTo(editorHeight + height - headerHeight, 1)
      expect(box(otherPanel()).height).toBe(otherHeight)
      await editorFitsItsPanel()
      expect(editorLayout().height).toBeGreaterThan(laidOutHeight + 80)
      expect(toggle(`Expand ${title}`).element()).toHaveAttribute('aria-expanded', 'false')
      expect(toggles()).not.toContain(`Collapse ${title}`)
    })

    it('comes back at its height when expanded', async () => {
      await padWithEditor()
      const height = box(panel()).height
      const editorHeight = box(editorPanel()).height
      press(`Collapse ${title}`)

      press(`Expand ${title}`)

      expect(box(panel()).height).toBe(height)
      expect(box(editorPanel()).height).toBe(editorHeight)
      expect(toggle(`Collapse ${title}`).element()).toHaveAttribute('aria-expanded', 'true')
    })
  })

  describe('a collapsed test output panel', () => {
    it('still shows the summary in its header, and a Run leaves it collapsed', async () => {
      await padWithCode(referenceSolution)
      press('Collapse Test output')

      press('Run')

      await expect.element(testOutputLine('8 of 8 passed')).toBeVisible()
      expect(toggles()).toContain('Expand Test output')
      expect(testOutputPanel().getByRole('listitem').elements()).toEqual([])
    })

    it('says "Did not run" in its header when the tests did not run', async () => {
      await padWithCode(BROKEN)
      press('Run')
      await expect.element(status()).toHaveTextContent('Did not compile')
      // Expanded, the panel says why in full, and its header says nothing.
      expect(testOutputLine('Tests did not run: your code did not compile.').element()).toBeVisible()
      expect(testOutputLine('Did not run').elements()).toEqual([])

      press('Collapse Test output')

      expect(testOutputLine('Did not run').element()).toBeVisible()
      expect(
        testOutputLine('Tests did not run: your code did not compile.').element(),
      ).not.toBeVisible()
    })

    it('has an empty header before the first Run', async () => {
      await padWithEditor()

      press('Collapse Test output')

      expect(testOutputLine('Run to see results').element()).not.toBeVisible()
      expect(testOutputPanel().element().textContent).toBe('Test outputRun to see results')
    })
  })

  describe('a collapsed console', () => {
    /** The line of the console panel that says exactly this. */
    const consoleLine = (text: string) => consolePanel().getByText(text, { exact: true })

    it('shows how many errors it holds in its header, and a Run leaves it collapsed', async () => {
      await padWithCode(BROKEN)
      press('Collapse Console')

      press('Run')

      await expect.element(consoleLine('1 error')).toBeVisible()
      expect(getComputedStyle(consoleLine('1 error').element()).color).toBe(themeColour('text-fail'))
      expect(toggles()).toContain('Expand Console')
      // The error itself is in the console, out of sight.
      expect(consoleLine('solution.ts:1:16: Unexpected "="').element()).not.toBeVisible()
    })

    it('shows nothing in its header when it holds no errors', async () => {
      await padWithCode(`${referenceSolution}\nconsole.log('all fine'); console.warn('a warning')`)
      press('Collapse Console')

      press('Run')

      await expect.poll(testRows).toEqual(ALL_PASSED)
      // Its title, its Clear button and the entries it hides.
      expect(consolePanel().element().textContent).toBe('ConsoleClearall finea warning')
    })

    it('does not show the count once it is expanded', async () => {
      await padWithCode(BROKEN)
      press('Collapse Console')
      press('Run')
      await expect.element(consoleLine('1 error')).toBeVisible()

      press('Expand Console')

      expect(consoleLine('1 error').elements()).toEqual([])
      expect(consoleEntries()[0]).toBeVisible()
    })
  })

  it('keeps the typed code through every collapse and expand, and Run uses it', async () => {
    // The code is nowhere but the editor. A second editor would open with the starter.
    const typed = `${referenceSolution}\nconsole.log('typed before any collapse')`
    await padWithCode(typed)
    const editor = mountedEditor()

    for (const title of ['Problem', 'Console', 'Test output']) {
      for (const change of ['Collapse', 'Expand']) {
        press(`${change} ${title}`)

        expect(mountedEditor()).toBe(editor)
        expect(editorText()).toBe(typed)
      }
    }
    press('Run')
    await expect.poll(consoleLines).toEqual(['typed before any collapse'])
    await expect.poll(testRows).toEqual(ALL_PASSED)
  })
})

describe('in the three-column layout', () => {
  /** How many columns the pad has now: three when the console is beside the editor, not under it. */
  const columns = () => (box(consolePanel()).left > box(editorPanel()).right ? 3 : 2)

  it('there are no collapse buttons', async () => {
    await padWithEditor()

    expect(columns()).toBe(3)
    expect(toggles()).toEqual([])
  })

  it('shows in full a panel collapsed in the narrow layout, and it is collapsed again when the pad narrows back', async () => {
    await page.viewport(1182, 800)
    await padWithCode(BROKEN)
    press('Run')
    await expect.element(status()).toHaveTextContent('Did not compile')
    for (const title of ['Problem', 'Console', 'Test output']) press(`Collapse ${title}`)

    await page.viewport(1280, 800)

    await expect.poll(columns).toBe(3)
    expect(toggles()).toEqual([])
    await expect.element(problemTitle()).toBeVisible()
    expect(consoleEntries()[0]).toBeVisible()
    expect(testOutputLine('Tests did not run: your code did not compile.').element()).toBeVisible()
    // Nothing of a collapsed header either: no summary in place of the content.
    expect(consolePanel().getByText('1 error', { exact: true }).element()).not.toBeVisible()
    expect(testOutputLine('Did not run').element()).not.toBeVisible()
    // Each at its full size: the problem panel about 22% wide, the other two half the height each.
    expect(box(problemPanel()).width).toBeGreaterThan(250)
    expect(box(consolePanel()).height).toBeGreaterThan(300)
    expect(box(testOutputPanel()).height).toBe(box(consolePanel()).height)

    await page.viewport(1182, 800)

    await expect.poll(columns).toBe(2)
    expect(toggles()).toEqual(['Expand Problem', 'Expand Console', 'Expand Test output'])
    expect(box(problemPanel()).width).toBeLessThan(50)
    expect(box(consolePanel()).height).toBeLessThan(40)
    expect(box(testOutputPanel()).height).toBeLessThan(40)
  })
})
