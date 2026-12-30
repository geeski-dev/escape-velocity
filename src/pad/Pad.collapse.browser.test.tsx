import { beforeEach, describe, expect, it } from 'vitest'
import { page } from 'vitest/browser'
import { pollRun } from '../runner/testHelpers'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import {
  ALL_PASSED,
  bottomPanel,
  box,
  consoleEntries,
  consoleLines,
  editorPanel,
  editorText,
  mountedEditor,
  openBottomTab,
  openTab,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  setUpPadTests,
  sidePanel,
  tab,
  tabText,
  testOutputPanel,
  testRows,
} from './testHelpers'

// The collapse buttons of the side panel and the bottom panel. The pad fills the window in these
// tests, so the window's width is the pad's.

setUpPadTests()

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

/** Does not compile: the tests do not run, and the console holds one error. */
const BROKEN = 'const broken = = 2'

describe('the collapse buttons', () => {
  it('are one for the side panel and one for the bottom panel, and none for the editor', async () => {
    await padWithEditor()

    expect(toggles()).toEqual(['Collapse side panel', 'Collapse bottom panel'])
    for (const name of toggles()) {
      expect(toggle(name!).element().localName).toBe('button')
      expect(toggle(name!).element()).toHaveAttribute('aria-expanded', 'true')
    }

    press('Collapse side panel')
    press('Collapse bottom panel')

    expect(toggles()).toEqual(['Expand side panel', 'Expand bottom panel'])
    for (const name of toggles()) {
      expect(toggle(name!).element()).toHaveAttribute('aria-expanded', 'false')
    }
  })
})

describe.each([1182, 1280])('at %i px wide', (width) => {
  beforeEach(() => page.viewport(width, 800))

  it('the side panel collapses to a thin strip and comes back, and the editor takes and gives back the width', async () => {
    await padWithEditor()
    const sideWidth = box(sidePanel()).width
    const editorWidth = box(editorPanel()).width
    await editorFitsItsPanel()
    const laidOutWidth = editorLayout().width

    press('Collapse side panel')

    const freed = sideWidth - box(sidePanel()).width
    expect(box(sidePanel()).width).toBeLessThan(50)
    expect(box(sidePanel()).left).toBe(12)
    await expect.element(problemPanel()).not.toBeVisible()
    expect(box(editorPanel()).width).toBeCloseTo(editorWidth + freed, 1)
    // Monaco has measured its box again, and not just been given a wider one.
    await editorFitsItsPanel()
    expect(Math.abs(editorLayout().width - laidOutWidth - freed)).toBeLessThanOrEqual(1)

    press('Expand side panel')

    expect(box(sidePanel()).width).toBe(sideWidth)
    expect(box(editorPanel()).width).toBe(editorWidth)
    await expect.element(problemPanel()).toBeVisible()
    await editorFitsItsPanel()
    expect(editorLayout().width).toBe(laidOutWidth)
  })

  it('the bottom panel collapses to its tabs and comes back, and the editor takes and gives back the height', async () => {
    await padWithEditor()
    const bottomHeight = box(bottomPanel()).height
    const editorHeight = box(editorPanel()).height
    await editorFitsItsPanel()
    const laidOutHeight = editorLayout().height

    press('Collapse bottom panel')

    const freed = bottomHeight - box(bottomPanel()).height
    expect(box(bottomPanel()).height).toBeLessThan(45)
    await expect.element(tab('Console')).toBeVisible()
    await expect.element(tab('Test output')).toBeVisible()
    await expect.element(testOutputPanel()).not.toBeVisible()
    expect(box(editorPanel()).height).toBeCloseTo(editorHeight + freed, 1)
    await editorFitsItsPanel()
    expect(Math.abs(editorLayout().height - laidOutHeight - freed)).toBeLessThanOrEqual(1)

    press('Expand bottom panel')

    expect(box(bottomPanel()).height).toBe(bottomHeight)
    expect(box(editorPanel()).height).toBe(editorHeight)
    await expect.element(testOutputPanel()).toBeVisible()
    await editorFitsItsPanel()
    expect(editorLayout().height).toBe(laidOutHeight)
  })
})

describe('a collapsed panel', () => {
  it('stays collapsed through a Run with results, whose passed count can be read', async () => {
    await padWithCode(referenceSolution)
    press('Collapse side panel')
    press('Collapse bottom panel')

    press('Run')

    await pollRun(() => tabText('Test output')).toBe('Test output 8/8')
    await expect.element(tab('Test output')).toBeVisible()
    expect(toggles()).toEqual(['Expand side panel', 'Expand bottom panel'])
    await expect.element(testOutputPanel()).not.toBeVisible()
  })

  it('stays collapsed through a Run that does not compile, whose error is counted and shows once expanded', async () => {
    await padWithCode(BROKEN)
    press('Collapse bottom panel')

    press('Run')

    await pollRun(() => tabText('Console')).toBe('Console 1 error')
    await expect.element(tab('Console')).toBeVisible()
    expect(tabText('Test output')).toBe('Test output Did not run')
    expect(toggles()).toContain('Expand bottom panel')
    expect(consoleEntries()[0]).not.toBeVisible()

    press('Expand bottom panel')

    expect(consoleEntries()[0]).toBeVisible()
  })

  it('stays collapsed when a tab is pressed, and opens on that tab', async () => {
    await padWithEditor()
    press('Collapse bottom panel')

    openTab('Console')

    expect(toggles()).toContain('Expand bottom panel')
    press('Expand bottom panel')
    expect(openBottomTab()).toBe('Console')
  })

  it('stays collapsed when the pad changes width', async () => {
    await padWithEditor()
    press('Collapse side panel')
    press('Collapse bottom panel')
    const [strip, header] = [box(sidePanel()).width, box(bottomPanel()).height]

    await page.viewport(1182, 800)

    await expect.poll(() => box(page.getByRole('main')).width).toBe(1182)
    expect(toggles()).toEqual(['Expand side panel', 'Expand bottom panel'])
    expect([box(sidePanel()).width, box(bottomPanel()).height]).toEqual([strip, header])
  })
})

it('keeps the typed code through every collapse and expand, and Run uses it', async () => {
  // The code is nowhere but the editor. A second editor would open with the starter.
  const typed = `${referenceSolution}\nconsole.log('typed before any collapse')`
  await padWithCode(typed)
  const editor = mountedEditor()

  for (const panel of ['side panel', 'bottom panel']) {
    for (const change of ['Collapse', 'Expand']) {
      press(`${change} ${panel}`)

      expect(mountedEditor()).toBe(editor)
      expect(editorText()).toBe(typed)
    }
  }
  press('Run')
  await pollRun(consoleLines).toEqual(['typed before any collapse'])
  await pollRun(testRows).toEqual(ALL_PASSED)
})
