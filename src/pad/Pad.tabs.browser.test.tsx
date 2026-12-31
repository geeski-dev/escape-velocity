import { flushSync } from 'react-dom'
import { describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { pollRun } from '../runner/testHelpers'
import type { RunEvent, Runner } from '../runner/runner'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import {
  bottomPanel,
  consoleEntries,
  consoleLines,
  consolePanel,
  editorInput,
  mountPad,
  bottomTabText,
  openTab,
  padWithCode,
  press,
  problemPanel,
  runButton,
  setUpPadTests,
  sidePanel,
  tab,
  tabText,
  testOutputLine,
  testOutputPanel,
  themeColour,
} from './testHelpers'

// The tabs of the side panel and the bottom panel: which is open, what switches it, and what their
// labels say. The switching rule and the labels' wording are tested in runView.test.ts too.

setUpPadTests()

const clearButton = () => page.getByRole('button', { name: 'Clear' })

/** A runner that sends only the events a test tells it to, so that a test can stop between two. */
function scriptedRunner() {
  let heard: (event: RunEvent) => void = () => {}
  const runner: Runner = {
    prepare: () => Promise.resolve({ status: 'ready' }),
    run: (_, listener) => {
      heard = listener
      return { discard: () => {} }
    },
  }
  return { runner, send: (event: RunEvent) => flushSync(() => heard(event)) }
}

describe('the side panel', () => {
  it('has the tabs Problem and Files, and opens on Problem', () => {
    mountPad()

    const tabs = sidePanel().getByRole('tab').elements()
    expect(tabs.map((each) => each.textContent)).toEqual(['Problem', 'Files'])
    expect(tabs[0]).toHaveAttribute('aria-selected', 'true')
    expect(problemPanel().element()).toBeVisible()
  })
})

describe('the bottom panel', () => {
  it('has the tabs Console and Test output, and opens on Test output', () => {
    mountPad()

    const tabs = bottomPanel().getByRole('tab').elements()
    expect(tabs.map((each) => each.textContent)).toEqual(['Console', 'Test output'])
    expect(bottomTabText()).toBe('Test output')
    expect(testOutputPanel().element()).toBeVisible()
    expect(consolePanel().element()).not.toBeVisible()
  })

  it('shows the tab that is clicked in place of the other, and Clear with Console only', async () => {
    mountPad()
    expect(clearButton().query()).toBeNull()

    await userEvent.click(tab('Console'))

    expect(consolePanel().element()).toBeVisible()
    expect(testOutputPanel().element()).not.toBeVisible()
    expect(clearButton().element()).toBeVisible()

    await userEvent.click(tab('Test output'))

    expect(testOutputPanel().element()).toBeVisible()
    expect(consolePanel().element()).not.toBeVisible()
    expect(clearButton().query()).toBeNull()
  })

  it('moves between its tabs with the arrow keys, Home and End, and is one stop for Tab', async () => {
    mountPad()
    await userEvent.click(tab('Console'))

    for (const [key, opened] of [
      ['ArrowRight', 'Test output'],
      ['ArrowRight', 'Console'],
      ['ArrowLeft', 'Test output'],
      ['Home', 'Console'],
      ['End', 'Test output'],
    ]) {
      await userEvent.keyboard(`{${key}}`)

      expect(bottomTabText()).toBe(opened)
      expect(document.activeElement).toBe(tab(opened).element())
    }
    expect((tab('Test output').element() as HTMLElement).tabIndex).toBe(0)
    expect((tab('Console').element() as HTMLElement).tabIndex).toBe(-1)
  })
})

describe('an arrow key held with another key', () => {
  it.each(['Control', 'Shift'])('is left to the browser with %s', async (held) => {
    mountPad()
    await userEvent.click(tab('Console'))
    // With Alt or Cmd it is the browser's Back, which a test page can't safely press.
    let prevented: boolean | undefined
    const listener = (event: KeyboardEvent) => {
      if (event.key === 'ArrowRight') prevented = event.defaultPrevented
    }
    window.addEventListener('keydown', listener)
    onTestFinished(() => window.removeEventListener('keydown', listener))

    await userEvent.keyboard(`{${held}>}{ArrowRight}{/${held}}`)

    expect(bottomTabText()).toBe('Console')
    expect(prevented).toBe(false)
  })
})

describe('the bottom panel during a Run', () => {
  it('switches to Test output when there are results', async () => {
    await padWithCode(referenceSolution)
    openTab('Console')

    press('Run')

    await pollRun(bottomTabText).toBe('Test output 8/8')
    expect(testOutputPanel().element()).toBeVisible()
  })

  it.each([
    ['the code did not compile', 'const broken = = 2'],
    ['the file threw while loading', `${referenceSolution}\nthrow new Error('broken')`],
  ])('switches to Console when %s, with the error in view', async (_, code) => {
    await padWithCode(code)
    expect(bottomTabText()).toBe('Test output')

    press('Run')

    await pollRun(bottomTabText).toBe('Console 1 error')
    expect(consoleEntries()[0]).toBeVisible()
  })

  it('is not switched by anything else: pressing Run, a result, an error, or the end', async () => {
    const { runner, send } = scriptedRunner()
    mountPad(runner)
    await expect.element(editorInput()).toBeInTheDocument()
    await expect.element(runButton()).toBeEnabled()
    openTab('Console')

    press('Run')
    send({ type: 'started' })
    send({ type: 'loaded' })
    expect(bottomTabText()).toBe('Console')

    send({ type: 'plan', tests: ['adds', 'divides'] })
    expect(bottomTabText()).toBe('Test output 0/2')
    send({ type: 'uncaught', error: { name: 'Error', message: 'late', frames: [] } })
    expect(bottomTabText()).toBe('Test output 0/2')

    // The user looks at the error while the tests still run.
    openTab('Console')
    send({ type: 'test', name: 'adds', result: 'passed' })
    send({ type: 'test', name: 'divides', result: 'passed' })
    send({ type: 'tests done' })
    send({ type: 'stopped' })
    expect(bottomTabText()).toBe('Console 1 error')
    // The other tab's label is there to read all the same.
    expect(tabText('Test output')).toBe('Test output 2/2')
  })
})

describe("the tabs' labels", () => {
  it('count the errors in Console, in the colour of an error, while Test output is open', async () => {
    await padWithCode(`${referenceSolution}\nconsole.error('one'); console.error('two')`)

    press('Run')

    await pollRun(bottomTabText).toBe('Test output 8/8')
    expect(tabText('Console')).toBe('Console 2 errors')
    const count = tab('Console').getByText('2 errors', { exact: true }).element()
    expect(count).toBeVisible()
    expect(getComputedStyle(count).color).toBe(themeColour('text-fail'))
  })

  it('say nothing of a log or a warning in Console', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('fine'); console.warn('a warning')`)

    press('Run')

    await pollRun(bottomTabText).toBe('Test output 8/8')
    await pollRun(consoleLines).toEqual(['fine', 'a warning'])
    expect(tabText('Console')).toBe('Console')
  })

  it('lose the count of errors when Console is cleared', async () => {
    await padWithCode('const broken = = 2')
    press('Run')
    await pollRun(bottomTabText).toBe('Console 1 error')

    press('Clear')

    expect(bottomTabText()).toBe('Console')
  })

  it('say that the tests did not run, beside why in the panel itself', async () => {
    await padWithCode('const broken = = 2')

    press('Run')

    await pollRun(() => tabText('Test output')).toBe('Test output Did not run')
    openTab('Test output')
    expect(testOutputLine('Tests did not run: your code did not compile.').element()).toBeVisible()
  })
})
