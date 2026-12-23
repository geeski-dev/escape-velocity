import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, describe, expect, it } from 'vitest'
import { page, userEvent, type Locator } from 'vitest/browser'
import '../theme.css'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/solution.ts?raw'
import { TEST_NAMES } from '../problems/JSU-1/testNames'
import { createRunner, type Runner } from '../runner/runner'
import { wait } from '../runner/testHelpers'
import { monaco } from './monaco'
import { Pad } from './Pad'

const runner = createRunner()

/**
 * The same runner with a short cutoff, so a test sees a Run through to its stop
 * without waiting 5 seconds. The pad's status still says "5 s": it never sets the cutoff.
 */
const quickRunner: Runner = {
  prepare: () => runner.prepare(),
  run: (input, listener) => runner.run({ ...input, cutoffMs: 500 }, listener),
}

// The pad runs its editor against JSU-1. Most tests here start from `referenceSolution`,
// so that all its hidden tests pass.

/** Text as the pad shows it: its code and bold spans without their marks. */
const asShown = (text: string) => text.replaceAll('`', '').replaceAll('**', '')

/** The names of JSU-1's hidden tests as the pad shows them, in order. */
const SHOWN_NAMES = TEST_NAMES.map(asShown)

/** JSU-1's rows in the test output panel when every hidden test passes. */
const ALL_PASSED = SHOWN_NAMES.map((name) => [name, 'passed'])

let root: Root | undefined
let container: HTMLElement | undefined
/** Renders the mounted pad again as it is. */
let renderPad = () => {}

/** Mounts the pad and returns once its first render is in the document. */
function mountPad(padRunner = runner) {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  renderPad = () => flushSync(() => root?.render(<Pad runner={padRunner} />))
  renderPad()
}

function unmountPad() {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
}

// Wide enough for the pad's three columns. Vitest's own default is a phone's 414 px, where
// the layout isn't designed and the editor has no width at all.
beforeEach(() => page.viewport(1280, 800))

afterEach(unmountPad)

/** The element Monaco takes typing from. It has focus when the editor does. */
const editorInput = () => page.getByRole('textbox', { name: 'Code' })
const editorPanel = () => page.getByRole('region', { name: 'solution.ts' })
const runButton = () => page.getByRole('button', { name: 'Run' })
const status = () => page.getByRole('status')
const padConsole = () => page.getByRole('log', { name: 'Console' })

const problemPanel = () => page.getByRole('region', { name: 'Problem' })
const testOutputPanel = () => page.getByRole('region', { name: 'Test output' })
const consolePanel = () => page.getByRole('region', { name: 'Console' })

/** The line of the test output panel that says exactly this. */
const testOutputLine = (text: string) => testOutputPanel().getByText(text, { exact: true })

/** What each row of the test output panel says, piece by piece: name, label, message, detail. */
const testRows = () =>
  testOutputPanel()
    .getByRole('listitem')
    .elements()
    .map((row) =>
      page
        .elementLocator(row)
        .getByRole('paragraph')
        .elements()
        .map((piece) => piece.textContent),
    )

/** The console's groups in the order shown: each one's heading, if it has one, and its entries. */
const consoleGroups = () =>
  Array.from(padConsole().element().children, (group) => ({
    heading: group.querySelector('h3')?.textContent ?? null,
    entries: Array.from(group.querySelectorAll('div')),
  }))

const consoleEntries = () => consoleGroups().flatMap(({ entries }) => entries)

/** The text of each console entry, in the order shown. */
const consoleLines = () => consoleEntries().map((entry) => entry.textContent)

/** What a part of the pad shows as inline code, in the order shown. */
const codeIn = (part: Locator) =>
  part
    .getByRole('code')
    .elements()
    .map((code) => code.textContent)

/** The colour the theme gives a text utility such as `text-fail`. */
function themeColour(className: string) {
  const probe = document.createElement('span')
  probe.className = className
  document.body.append(probe)
  const colour = getComputedStyle(probe).color
  probe.remove()
  return colour
}

/** The mounted pad's editor, through Monaco's own API. */
const mountedEditor = () => monaco.editor.getEditors()[0]

const editorText = () => mountedEditor().getValue()

/**
 * Replaces what is in a mounted pad's editor, in one edit. It goes through Monaco's API
 * because typed code would set off the editor's own help, such as closing brackets.
 */
async function fillEditor(code: string) {
  // Not `toBeVisible`: the element Monaco takes its input from can have no width.
  await expect.element(editorInput()).toBeInTheDocument()
  // The editor's React wrapper starts listening for edits in an effect that runs just after
  // the editor appears. Rendering again runs any effect still waiting, so this edit is heard.
  renderPad()
  mountedEditor().setValue(code)
}

/** Mounts a pad with code in its editor and waits until it can run. */
async function padWithCode(code: string, padRunner = runner) {
  mountPad(padRunner)
  await fillEditor(code)
  await expect.element(runButton()).toBeEnabled()
}

/** Clicks and returns once React has rendered the result, before any Run event can arrive. */
function press(name: string) {
  const button = page.getByRole('button', { name }).element() as HTMLButtonElement
  flushSync(() => button.click())
}

describe('the pad shell', () => {
  it('shows an editor labelled solution.ts, a Run control, a test output panel and a console area', async () => {
    mountPad()

    await expect.element(editorPanel()).toBeVisible()
    await expect.element(editorPanel().getByText('solution.ts', { exact: true })).toBeVisible()
    await expect.element(editorPanel().getByRole('textbox', { name: 'Code' })).toBeInTheDocument()
    await expect.element(runButton()).toBeVisible()
    await expect.element(testOutputPanel()).toBeVisible()
    await expect.element(padConsole()).toBeVisible()
  })
})

describe('the problem panel', () => {
  it("shows JSU-1's ID, title, difficulty, Target and Window", async () => {
    mountPad()

    await expect.element(problemPanel().getByText('JSU-1', { exact: true })).toBeVisible()
    await expect
      .element(problemPanel().getByRole('heading', { name: 'Debounce with cancel and flush' }))
      .toBeVisible()
    const terms = problemPanel().getByRole('term').elements()
    const definitions = problemPanel().getByRole('definition').elements()
    expect(terms.map((term, index) => [term.textContent, definitions[index].textContent])).toEqual([
      ['Difficulty', '2 of 5'],
      ['Target', '20 min'],
      ['Window', '30 min'],
    ])
  })

  it('shows the prompt, the contract with its notes under it, then Core, and nothing else', () => {
    mountPad()
    const { prompt, contract, contractNotes, core } = jsu1.manifest

    expect(problemPanel().element().textContent).toBe(
      [
        'Problem',
        'JSU-1',
        'Debounce with cancel and flush',
        ...['Difficulty', '2 of 5', 'Target', '20 min', 'Window', '30 min'],
        asShown(prompt),
        'Contract',
        contract,
        ...contractNotes.map(asShown),
        'Core',
        ...core.map(asShown),
      ].join(''),
    )
    const shownCore = problemPanel().getByRole('listitem').elements()
    expect(shownCore.map((requirement) => requirement.textContent)).toEqual(core.map(asShown))
    // Written out by hand, so that one line with a code span and bold doesn't rest on `asShown`.
    expect(shownCore[0].textContent).toBe(
      'The trailing call fires wait ms after the last call, with the latest args and this.',
    )
  })

  it('shows code spans as inline code and bold as bold', () => {
    mountPad()

    // One from each of the prompt, the contract note and Core.
    expect(codeIn(problemPanel())).toEqual(
      expect.arrayContaining(['debounce(fn, wait, options)', 'trailing: true', 'cancel()']),
    )
    const bold = problemPanel().getByRole('strong').elements()
    expect(bold.map((span) => span.textContent)).toEqual(['last'])
  })
})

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
      mountPad()
      await expect.element(editorInput()).toBeInTheDocument()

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

    it('has the problem panel, then the editor, then the test output panel above the console', async () => {
      mountPad()
      await expect.element(editorInput()).toBeInTheDocument()

      expect(box(problemPanel()).right).toBeLessThan(box(editorPanel()).left)
      expect(box(editorPanel()).right).toBeLessThan(box(testOutputPanel()).left)
      expect(box(testOutputPanel()).bottom).toBeLessThan(box(consolePanel()).top)
      expect(box(testOutputPanel()).left).toBe(box(consolePanel()).left)
      expect(box(testOutputPanel()).width).toBe(box(consolePanel()).width)
    })

    it('keeps the editor the widest, with the other two columns at their minimums or more', async () => {
      mountPad()
      await expect.element(editorInput()).toBeInTheDocument()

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
    mountPad()
    await expect.element(editorInput()).toBeInTheDocument()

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

describe('text from the hidden tests', () => {
  it('has its code spans shown as inline code in test names, failure messages and console headings', async () => {
    // No debouncing at all, so the first test fails on an assertion whose message has a code span.
    await padWithCode(`
      export function debounce(fn: () => void) {
        console.log('debounce called')
        return fn
      }
    `)

    press('Run')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    const firstRow = testOutputPanel().getByRole('listitem').first()
    expect(firstRow.element().textContent).toContain(
      'fired before wait ms had passed since the last call',
    )
    // Once in the test's name and once in its message.
    expect(codeIn(firstRow)).toEqual(['wait', 'wait'])
    expect(codeIn(testOutputPanel())).toEqual(expect.arrayContaining(['this', 'cancel()', 'flush()']))
    const firstHeading = padConsole().getByRole('heading').first()
    expect(firstHeading.element().textContent).toBe(SHOWN_NAMES[0])
    expect(codeIn(firstHeading)).toEqual(['wait'])
  })
})

describe("a failure message that holds text from the user's code", () => {
  it.each(['2 ** 3 ** 4', 'call `flush()` before `cancel()`'])(
    'shows a thrown "%s" exactly as written',
    async (text) => {
      await padWithCode(`
        export function debounce() {
          throw new Error(${JSON.stringify(text)})
        }
      `)

      press('Run')

      await expect
        .poll(testRows)
        .toEqual(SHOWN_NAMES.map((name) => [name, 'failed', `Error: ${text}`]))
    },
  )

  it('shows a failed assertion that has no message of its own exactly as written', async () => {
    // Every assertion in JSU-1's hidden test has a message, so this Run gets a hidden test
    // with one that has none. Its failure message is then chai's whole text, value included.
    const hiddenTestSource = `
      import { expect, test } from 'pad:test'
      import { label } from './solution'

      test('labels the power', () => {
        expect(label()).to.equal('eight')
      })
    `
    const value = '2 ** 3 ** `4`'
    const reported: string[] = []
    await padWithCode(`export const label = () => ${JSON.stringify(value)}`, {
      prepare: () => runner.prepare(),
      run: (input, listener) =>
        runner.run({ ...input, hiddenTestSource, requires: [] }, (event) => {
          if (event.type === 'test' && event.result === 'failed') reported.push(event.message)
          listener(event)
        }),
    })

    press('Run')

    await expect
      .poll(testRows)
      .toEqual([['labels the power', 'failed', expect.stringContaining(value)]])
    // The whole line is the runner's own text for the failure, which is chai's.
    expect(testRows()[0][2]).toBe(reported[0])
  })
})

describe('the Run control', () => {
  it('reads "Preparing…" and is disabled until the compiler is ready', async () => {
    mountPad()

    const preparing = page.getByRole('button', { name: 'Preparing…' }).query()
    expect(preparing).toBeDisabled()

    await expect.element(runButton()).toBeEnabled()
  })
})

describe('a Run', () => {
  it('prints what the code logs and says when the tests are done', async () => {
    mountPad()
    await fillEditor(
      `${referenceSolution}
       console.log('hello from the pad'); setTimeout(() => console.log('and later'), 30)`,
    )
    await expect.element(runButton()).toBeEnabled()

    press('Run')
    expect(status().element()).toHaveTextContent('Running…')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    await expect.poll(consoleLines).toEqual(['hello from the pad', 'and later'])
  })

  it('reads "Running…" while a test runs, after the file has loaded', async () => {
    // The test never finishes, so the Run stays in this state until the cutoff, 500 ms in.
    await padWithCode(`export function debounce() { while (true) {} }`, quickRunner)

    press('Run')
    await wait(250)

    expect(status().element().textContent).toBe('Running…')
    await expect.element(status()).toHaveTextContent('Sandbox stopped after 5 s')
    // Not "your file did not finish loading": it had.
    expect(status().element().textContent).toBe('Sandbox stopped after 5 s')
  })

  it('shows each console level in its own colour', async () => {
    await padWithCode(`
      ${referenceSolution}
      console.log('a log')
      console.info('some info')
      console.warn('a warning')
      console.error('an error')
      console.debug('a debug line')
    `)

    press('Run')
    await expect
      .poll(consoleLines)
      .toEqual(['a log', 'some info', 'a warning', 'an error', 'a debug line'])

    const colours = consoleEntries().map((entry) => getComputedStyle(entry).color)
    expect(new Set(colours).size).toBe(5)
  })

  it('clears the results and the console at once when Run is pressed, and discards the earlier Run', async () => {
    await padWithCode(`${referenceSolution}\nsetInterval(() => console.log('tick'), 5)`)
    press('Run')
    await expect.poll(consoleLines).toContain('tick')
    await expect.poll(testRows).toEqual(ALL_PASSED)

    await fillEditor(
      `${referenceSolution}\nsetTimeout(() => console.log('second Run'), 40)`,
    )
    press('Run')
    expect(consoleLines()).toEqual([])
    expect(testRows()).toEqual([])
    // Nothing but the panel's title.
    expect(testOutputPanel().element().textContent).toBe('Test output')

    await expect.poll(consoleLines).toEqual(['second Run'])
  })

  it('removes its sandbox when the pad goes away', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('here')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['here'])
    expect(document.querySelectorAll('iframe')).toHaveLength(1)

    unmountPad()

    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
})

describe('code typed into the editor', () => {
  it('is what the next Run runs', async () => {
    // Real clicks and key presses only, with no call to Monaco's API: the pad has to hear the
    // edit the way it hears the user's.
    mountPad()
    await expect.element(runButton()).toBeEnabled()
    // Puts the cursor in the starter's first line. The keys then open an empty line above it.
    await editorPanel().getByText('debounce').click()
    await expect.element(editorInput()).toHaveFocus()
    await userEvent.keyboard('{Home}{Enter}{ArrowUp}')

    await userEvent.keyboard(`console.log('typed by hand')`)
    await runButton().click()

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(consoleLines()).toEqual(['typed by hand'])
  })
})

describe('the Run shortcut', () => {
  const SHORTCUTS = [
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
  ]

  it.each(SHORTCUTS)('%s in the editor starts a Run and leaves the text alone', async (_, keys) => {
    mountPad()
    await expect.element(runButton()).toBeEnabled()
    await editorPanel().getByText('debounce').click()
    await expect.element(editorInput()).toHaveFocus()

    await userEvent.keyboard(keys)

    // Shows once every test has reported; the count of passed tests shows before that.
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(testOutputLine('0 of 8 passed').element()).toBeVisible()
    expect(testRows().map(([name, label]) => [name, label])).toEqual(
      SHOWN_NAMES.map((name) => [name, 'failed']),
    )
    expect(editorText()).toBe(jsu1.starter)
  })

  it.each(SHORTCUTS)('%s starts a Run when nothing has focus', async (_, keys) => {
    await padWithCode(referenceSolution)
    expect(document.activeElement).toBe(document.body)

    await userEvent.keyboard(keys)

    await expect.poll(testRows).toEqual(ALL_PASSED)
  })

  it('starts one Run when the keys are held down on a focused Run button', async () => {
    // Counted, because the pad shows only the last Run: an extra one would be discarded unseen.
    let runs = 0
    await padWithCode(referenceSolution, {
      prepare: () => runner.prepare(),
      run: (input, listener) => {
        runs += 1
        return runner.run(input, listener)
      },
    })
    ;(runButton().element() as HTMLButtonElement).focus()

    await userEvent.keyboard('{Control>}{Enter>3/}{/Control}')

    await expect.poll(testRows).toEqual(ALL_PASSED)
    expect(runs).toBe(1)
  })

  it('does nothing until the compiler is ready, not even in the editor', async () => {
    mountPad({ ...runner, prepare: () => new Promise(() => {}) })
    await editorPanel().getByText('debounce').click()
    await expect.element(editorInput()).toHaveFocus()

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}')

    expect(testOutputLine('Run to see results').element()).toBeVisible()
    expect(status().element().textContent).toBe('')
    expect(editorText()).toBe(jsu1.starter)
  })
})

describe('type errors in the editor', () => {
  it('are underlined under strict checking as the user types, and do not block Run', async () => {
    await padWithCode(`${referenceSolution}\n`)
    const editor = mountedEditor()
    editor.setPosition({ lineNumber: editor.getModel()!.getLineCount(), column: 1 })
    editor.focus()
    // An error only under strict checking: `x` has no type. It is the file's one error.
    await userEvent.keyboard('const same = x => x')

    await expect
      .poll(() => document.querySelectorAll('.squiggly-error').length, { timeout: 5000 })
      .toBe(1)
    press('Run')
    await expect.poll(testRows).toEqual(ALL_PASSED)
  })
})

describe('JSU-1 in the pad', () => {
  it('opens with the starter in the editor', async () => {
    mountPad()

    await expect.element(editorInput()).toBeInTheDocument()
    expect(editorText()).toBe(jsu1.starter)
  })

  it('shows eight failed rows and "0 of 8 passed" when the starter is run', async () => {
    mountPad()
    await expect.element(runButton()).toBeEnabled()

    press('Run')

    await expect.element(testOutputLine('0 of 8 passed')).toBeVisible()
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    // Every row has a message too: the name and message of the error the starter makes each test
    // throw. A thrown error has no detail, so a row is its name, its label and that message.
    expect(testRows()).toEqual(
      SHOWN_NAMES.map((name) => expect.arrayContaining([name, 'failed', expect.any(String)])),
    )
    for (const row of testRows()) expect(row.length).toBeGreaterThanOrEqual(3)
  })

  it('shows eight passed rows and "8 of 8 passed" for the reference solution', async () => {
    await padWithCode(referenceSolution)

    press('Run')

    await expect.poll(testRows).toEqual(ALL_PASSED)
    expect(testOutputLine('8 of 8 passed').element()).toBeVisible()
  })
})

describe('the test output panel', () => {
  it('says "Run to see results" before the first Run', () => {
    mountPad()

    expect(testOutputLine('Run to see results').element()).toBeVisible()
  })

  it('lists the tests by name alone until they report', async () => {
    await padWithCode(`export function debounce() { while (true) {} }`, quickRunner)

    press('Run')

    await expect.poll(testRows).toEqual(SHOWN_NAMES.map((name) => [name]))
  })

  it('labels the test the cutoff stopped "timed out" and the later ones "not run"', async () => {
    await padWithCode(`export function debounce() { while (true) {} }`, quickRunner)

    press('Run')

    const [first, ...rest] = SHOWN_NAMES
    await expect
      .poll(testRows)
      .toEqual([[first, 'timed out'], ...rest.map((name) => [name, 'not run'])])
  })

  it('shows the message of a failed assertion, then its detail as a quieter line', async () => {
    // No debouncing at all.
    await padWithCode(`
      export function debounce(fn: () => void) {
        return fn
      }
    `)

    press('Run')

    // The detail is chai's own text; see runner.hiddenTests.browser.test.ts.
    const message = 'fired before wait ms had passed since the last call'
    const detail = 'expected 3 to equal +0'
    await expect.poll(testRows).toContainEqual([SHOWN_NAMES[0], 'failed', message, detail])
    const colourOf = (text: string) =>
      getComputedStyle(testOutputLine(text).first().element()).color
    expect(colourOf(message)).toBe(themeColour('text-text'))
    expect(colourOf(detail)).toBe(themeColour('text-muted'))
  })

  it('shows no second line when a test failed because code threw', async () => {
    await padWithCode(`
      export function debounce() {
        throw new TypeError('x is broken')
      }
    `)

    press('Run')

    await expect
      .poll(testRows)
      .toEqual(SHOWN_NAMES.map((name) => [name, 'failed', 'TypeError: x is broken']))
  })

  it('never shows a line of the hidden test', async () => {
    mountPad()
    await expect.element(runButton()).toBeEnabled()
    press('Run')
    await expect.element(testOutputLine('0 of 8 passed')).toBeVisible()

    // Short lines, such as a closing bracket, could turn up in any text.
    const sourceLines = jsu1.hiddenTestSource
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 15)
    expect(sourceLines.length).toBeGreaterThan(50)
    const shown = container!.innerHTML + container!.textContent
    expect(sourceLines.filter((line) => shown.includes(line))).toEqual([])
  })
})

describe('logs made during a test', () => {
  it("sit under that test's name, apart from the ones made during none", async () => {
    await padWithCode(`
      console.log('while loading')
      export function debounce() {
        console.log('debounce called')
        throw new Error('not written yet')
      }
    `)

    press('Run')

    await expect.poll(testRows).toHaveLength(SHOWN_NAMES.length)
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    const groups = consoleGroups().map(({ heading, entries }) => [
      heading,
      ...entries.map((entry) => entry.textContent),
    ])
    expect(groups).toEqual([
      [null, 'while loading'],
      ...SHOWN_NAMES.map((name) => [name, 'debounce called']),
    ])
  })
})

describe('an error that nothing catches', () => {
  it('shows in the console as an ungrouped error entry, and every test still passes', async () => {
    await padWithCode(
      `${referenceSolution}\nsetTimeout(() => { throw new TypeError('from a timer') }, 0)`,
    )

    press('Run')

    await expect.poll(consoleLines).toEqual(['TypeError: from a timer'])
    expect(consoleGroups()[0].heading).toBeNull()
    expect(getComputedStyle(consoleEntries()[0]).color).toBe(themeColour('text-fail'))
    await expect.poll(testRows).toEqual(ALL_PASSED)
  })
})

describe('a syntax error', () => {
  it('shows in the console as an error entry with file, line and column, and the Run ends', async () => {
    await padWithCode('const ok = 1\nconst broken = = 2')

    press('Run')

    // The text after the position is esbuild's own; see runner.browser.test.ts.
    await expect.poll(consoleLines).toEqual(['solution.ts:2:16: Unexpected "="'])
    expect(getComputedStyle(consoleEntries()[0]).color).toBe(themeColour('text-fail'))
    expect(status().element().textContent).toBe('Did not compile')
    expect(
      testOutputLine('Tests did not run: your code did not compile.').element(),
    ).toBeVisible()
  })
})

describe('a file without the export the hidden test imports', () => {
  it('shows in the console as an error entry against the file, with no line or column', async () => {
    await padWithCode(`function debounce() {}`)

    press('Run')

    await expect.poll(consoleLines).toEqual(['solution.ts: No export named `debounce`.'])
    expect(status().element().textContent).toBe('Did not compile')
  })
})

describe('a file that throws while loading', () => {
  it('shows the error in the console as an error entry, and the sandbox stays live', async () => {
    await padWithCode(
      `${referenceSolution}\nconsole.log('before the throw'); throw new TypeError('x is broken')`,
    )

    press('Run')

    await expect.poll(consoleLines).toEqual(['before the throw', 'TypeError: x is broken'])
    expect(getComputedStyle(consoleEntries()[1]).color).toBe(themeColour('text-fail'))
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(
      testOutputLine('Tests did not run: your file threw an error while loading.').element(),
    ).toBeVisible()
  })

  // Each line is what String() gives the thrown value in JavaScript.
  it.each([
    [`throw new Error()`, 'Error'],
    [`throw 'only a string'`, 'only a string'],
  ])('shows %s as "%s"', async (code, line) => {
    await padWithCode(`${referenceSolution}\n${code}`)

    press('Run')

    await expect.poll(consoleLines).toEqual([line])
  })
})

describe('the cutoff', () => {
  it('ends a normal Run with "Sandbox stopped after 5 s"', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('done')`, quickRunner)

    press('Run')

    await expect.element(status()).toHaveTextContent('Sandbox stopped after 5 s')
    expect(status().element().textContent).toBe('Sandbox stopped after 5 s')
    expect(consoleLines()).toEqual(['done'])
    expect(testRows()).toEqual(ALL_PASSED)
  })

  it('ends a Run whose file threw while loading the same way', async () => {
    await padWithCode(`${referenceSolution}\nthrow new Error('broken')`, quickRunner)

    press('Run')

    await expect.element(status()).toHaveTextContent('Sandbox stopped after 5 s')
  })

  it('says the file did not finish loading when it was still loading', async () => {
    await padWithCode(`${referenceSolution}\nwhile (true) {}`, quickRunner)

    press('Run')

    await expect
      .element(status())
      .toHaveTextContent('Stopped after 5 s: your file did not finish loading')
    expect(
      testOutputLine(
        'Tests did not run: your file did not finish loading before the sandbox was stopped.',
      ).element(),
    ).toBeVisible()
    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
})

describe('the Clear button', () => {
  it('empties the console and leaves the test output panel alone', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('one'); console.log('two')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['one', 'two'])
    await expect.poll(testRows).toEqual(ALL_PASSED)

    press('Clear')

    expect(consoleLines()).toEqual([])
    expect(testRows()).toEqual(ALL_PASSED)
  })
})
