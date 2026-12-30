import { describe, expect, it, onTestFinished, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import { MADE_UP_ORBIT } from '../problems/madeUpManifests'
import type { Problem } from '../problems/problem'
import { DEFINE_GET_STUCK, frameAt, pollRun, sandboxes, wait } from '../runner/testHelpers'
import {
  ALL_PASSED,
  asShown,
  clickFirstLine,
  codeIn,
  consoleEntries,
  consoleGroups,
  consoleLines,
  consoleLog,
  debugButton,
  editorInput,
  editorPanel,
  editorText,
  fillEditor,
  mountedEditor,
  mountPad,
  neverStartingRunner,
  openTab,
  padContainer,
  padOnProblem,
  padReadyToRun,
  padWithCode,
  padWithEditor,
  press,
  problemPanel,
  quickRunner,
  runButton,
  runner,
  setUpPadTests,
  SHOWN_NAMES,
  status,
  stopButton,
  tab,
  testOutputLine,
  testOutputPanel,
  testRows,
  themeColour,
  unmountPad,
} from './testHelpers'

// The pad runs its editor against JSU-1. Most tests here start from `referenceSolution`,
// so that all its hidden tests pass.

/** A file that loads, and whose `debounce` gets stuck when the first hidden test calls it. */
const STUCK_DEBOUNCE = `${DEFINE_GET_STUCK}\nexport function debounce() { getStuck() }`

const DEBUG_RUN_STATUS = 'Debug Run: no cutoff. Press Stop to end it.'
const LIVE_STATUS = 'Sandbox live: listening for late output'
const STILL_LOADING_STATUS = 'Stopped after 5 s: your file was still running or paused'

setUpPadTests()

describe('the pad shell', () => {
  it('shows an editor labelled solution.ts, a Run control, a test output panel and a console area', async () => {
    mountPad()

    await expect.element(editorPanel()).toBeVisible()
    await expect.element(editorPanel().getByText('solution.ts', { exact: true })).toBeVisible()
    await expect.element(editorPanel().getByRole('textbox', { name: 'Code' })).toBeInTheDocument()
    await expect.element(runButton()).toBeVisible()
    await expect.element(testOutputPanel()).toBeVisible()
    openTab('Console')
    await expect.element(consoleLog()).toBeVisible()
  })
})

describe('the problem panel', () => {
  /** JSU-1's difficulty, Target and Window as the panel shows them: each term and its value. */
  const FACTS = [
    ['Difficulty', '2 of 5'],
    ['Target', '20 min'],
    ['Window', '30 min'],
  ]

  it("shows JSU-1's ID, title, difficulty, Target and Window", async () => {
    mountPad()

    await expect.element(problemPanel().getByText('JSU-1', { exact: true })).toBeVisible()
    await expect
      .element(problemPanel().getByRole('heading', { name: 'Debounce with cancel and flush' }))
      .toBeVisible()
    const terms = problemPanel().getByRole('term').elements()
    const definitions = problemPanel().getByRole('definition').elements()
    expect(terms.map((term, index) => [term.textContent, definitions[index].textContent])).toEqual(
      FACTS,
    )
  })

  it('shows the prompt, the contract with its notes under it, then Core, and nothing else', () => {
    mountPad()
    const { prompt, contract, contractNotes, core } = jsu1.manifest

    expect(problemPanel().element().textContent).toBe(
      [
        'Problem',
        'JSU-1',
        'Debounce with cancel and flush',
        ...FACTS.flat(),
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
    openTab('Console')
    const firstHeading = consoleLog().getByRole('heading').first()
    expect(firstHeading.element().textContent).toBe(SHOWN_NAMES[0])
    expect(codeIn(firstHeading)).toEqual(['wait'])
  })
})

describe("a failure message that holds text from the user's code", () => {
  it.each(['2 ** 3 ** 4', 'call `flush()` before `cancel()`'])(
    'shows a thrown "%s" exactly as written',
    async (text) => {
      const code = `
        export function debounce() {
          throw new Error(${JSON.stringify(text)})
        }
      `
      await padWithCode(code)

      press('Run')

      const { line, column } = frameAt(code, 'new Error')
      await pollRun(testRows)
        .toEqual(
          SHOWN_NAMES.map((name) => [
            name,
            'failed',
            `Error: ${text}`,
            `solution.ts:${line}:${column}`,
          ]),
        )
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

    await pollRun(testRows)
      .toEqual([['labels the power', 'failed', expect.stringContaining(value)]])
    // The whole line is the runner's own text for the failure, which is chai's.
    expect(testRows()[0][2]).toBe(reported[0])
  })
})

describe('a problem with several files', () => {
  it("runs every file, in the files list's order: the editor's, and the others as their starters have them", async () => {
    // MADE UP FOR TESTS. Not a problem: the editor's file reads a word from a second file.
    // Its starter holds the files in another order than its files list.
    const twoFiles: Problem = {
      manifest: { ...MADE_UP_ORBIT, id: 'MADE-UP-TWO-FILES', files: ['solution.ts', 'words.ts'] },
      starter: {
        'words.ts': `export const WORD = 'from the second file'\n`,
        'solution.ts': `export function madeUp(): void {}\n`,
      },
      hiddenTestSource: `
        import { expect, test } from 'pad:test'
        import { word } from './solution'

        test('reads the second file', () => {
          expect(word()).to.equal('from the second file')
        })
      `,
    }
    const edited = `import { WORD } from './words'\nexport const word = () => WORD\n`
    const sent: string[][] = []
    await padOnProblem(twoFiles, edited, {
      prepare: () => runner.prepare(),
      run: (input, listener) => {
        sent.push(Object.keys(input.files))
        return runner.run(input, listener)
      },
    })

    press('Run')

    await pollRun(testRows).toEqual([['reads the second file', 'passed']])
    expect(sent).toEqual([['solution.ts', 'words.ts']])
  })
})

describe('the Run control', () => {
  it('reads "Preparing…" and is disabled until the compiler is ready', async () => {
    mountPad()

    const preparing = page.getByRole('button', { name: 'Preparing…' }).query()
    expect(preparing).toBeDisabled()

    await expect.element(runButton()).toBeEnabled()
  })

  it('has a Debug button beside it, disabled until the compiler is ready, and no Stop button', async () => {
    mountPad()

    expect(debugButton().element()).toBeDisabled()
    expect(stopButton().query()).toBeNull()

    await expect.element(debugButton()).toBeEnabled()
    expect(stopButton().query()).toBeNull()
  })
})

describe('a Run', () => {
  it('prints what the code logs and says when the tests are done', async () => {
    await padWithCode(
      `${referenceSolution}
       console.log('hello from the pad'); setTimeout(() => console.log('and later'), 30)`,
    )

    press('Run')
    expect(status().element()).toHaveTextContent('Running…')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    await pollRun(consoleLines).toEqual(['hello from the pad', 'and later'])
  })

  it('reads "Running…" while a test runs, after the file has loaded', async () => {
    // The test never finishes, so the Run stays in this state until the cutoff, 500 ms in.
    await padWithCode(STUCK_DEBOUNCE, quickRunner)

    press('Run')
    await wait(250)

    expect(status().element().textContent).toBe('Running…')
    await expect.element(status()).toHaveTextContent('Sandbox stopped after 5 s')
    // The file had loaded, so this is not the still-loading status.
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
    await pollRun(consoleLines)
      .toEqual(['a log', 'some info', 'a warning', 'an error', 'a debug line'])

    const colours = consoleEntries().map((entry) => getComputedStyle(entry).color)
    expect(new Set(colours).size).toBe(5)
  })

  it('clears the results and the console at once when Run is pressed, and discards the earlier Run', async () => {
    await padWithCode(`${referenceSolution}\nsetInterval(() => console.log('tick'), 5)`)
    press('Run')
    await pollRun(consoleLines).toContain('tick')
    await pollRun(testRows).toEqual(ALL_PASSED)

    await fillEditor(
      `${referenceSolution}\nsetTimeout(() => console.log('second Run'), 40)`,
    )
    press('Run')
    expect(consoleLines()).toEqual([])
    expect(testRows()).toEqual([])
    // Nothing but the panel's title.
    expect(testOutputPanel().element().textContent).toBe('Test output')

    await pollRun(consoleLines).toEqual(['second Run'])
  })

  it('lets clicks through to the pad while its test sandbox is drawn over the window', async () => {
    await padWithCode(`console.log('to be cleared')\n${referenceSolution}`)
    await userEvent.click(runButton())
    await expect.element(status()).toHaveTextContent(LIVE_STATUS)
    const { width, height } = sandboxes()[0].getBoundingClientRect()
    expect([width, height]).toEqual([window.innerWidth, window.innerHeight])

    // Real clicks: the browser gives each to whatever is on top at that point.
    await userEvent.click(editorPanel())
    await expect.element(editorInput()).toHaveFocus()
    await userEvent.click(tab('Console'))
    await userEvent.click(page.getByRole('button', { name: 'Clear' }))
    expect(consoleLines()).toEqual([])

    // The driver waits for whatever is in a click's way to go. The sandbox still being here is
    // what shows that the clicks went through it.
    expect(sandboxes()).toHaveLength(1)
  })

  it('draws every animation frame of a hidden test that changes its page, with the pad over the sandbox', async () => {
    // MADE UP FOR TESTS. Not a problem. Chromium slows a frame that is never drawn to one
    // animation frame a second, and then the cutoff comes first (DECISIONS.md D25). What moves
    // is in the sandbox's far corner from the strip of it that the pad leaves uncovered.
    const moving: Problem = {
      manifest: { ...MADE_UP_ORBIT, id: 'MADE-UP-MOVING' },
      starter: { 'solution.ts': `export function madeUp(): void {}\n` },
      hiddenTestSource: `
        import { test } from 'pad:test'

        test('moves a box in each of 60 frames', async () => {
          const box = document.createElement('div')
          Object.assign(box.style, {
            position: 'fixed',
            right: '0',
            bottom: '0',
            width: '100px',
            height: '100px',
            background: 'white',
          })
          document.body.append(box)
          for (let frame = 1; frame <= 60; frame += 1) {
            box.style.right = frame + 'px'
            await new Promise(requestAnimationFrame)
          }
        })
      `,
    }
    mountPad(runner, moving)
    await expect.element(runButton()).toBeEnabled()

    press('Run')

    await pollRun(testRows).toEqual([['moves a box in each of 60 frames', 'passed']])
  })

  it('removes its sandbox when the pad goes away', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('here')`)
    press('Run')
    await pollRun(consoleLines).toEqual(['here'])
    expect(sandboxes()).toHaveLength(1)

    unmountPad()

    expect(sandboxes()).toHaveLength(0)
  })
})

describe('code typed into the editor', () => {
  it('is what the next Run runs', async () => {
    // Real clicks and key presses only, with no call to Monaco's API: the pad has to hear the
    // edit the way it hears the user's.
    await padReadyToRun()
    // Puts the cursor in the starter's first line. The keys then open an empty line above it.
    await clickFirstLine()
    await userEvent.keyboard('{Home}{Enter}{ArrowUp}')

    await userEvent.keyboard(`console.log('typed by hand')`)
    await runButton().click()

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(consoleLines()).toEqual(['typed by hand'])
  })

  it('goes where the tests click, on a page the browser never finds idle', async () => {
    // Resizing the window can leave Chromium's tab like this for good, so for every later test
    // file in it too. Monaco colours code when the page is idle, so here it may never do so.
    vi.stubGlobal('requestIdleCallback', () => 0)
    onTestFinished(() => void vi.unstubAllGlobals())
    await padWithEditor()

    await clickFirstLine()
    // Still not coloured: a coloured line has an element for each word. Typing colours it.
    expect(editorPanel().getByText('debounce').elements()).toEqual([])
    await userEvent.keyboard('{Home}a')

    expect(editorText()).toBe(`a${jsu1.starter['solution.ts']}`)
  })
})

describe('the Run shortcut', () => {
  const SHORTCUTS = [
    ['Cmd+Enter', '{Meta>}{Enter}{/Meta}'],
    ['Ctrl+Enter', '{Control>}{Enter}{/Control}'],
  ]

  it.each(SHORTCUTS)('%s in the editor starts a Run and leaves the text alone', async (_, keys) => {
    await padReadyToRun()
    await clickFirstLine()

    await userEvent.keyboard(keys)

    // Shows once every test has reported; the count of passed tests shows before that.
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(testOutputLine('0 of 8 passed').element()).toBeVisible()
    expect(testRows().map(([name, label]) => [name, label])).toEqual(
      SHOWN_NAMES.map((name) => [name, 'failed']),
    )
    expect(editorText()).toBe(jsu1.starter['solution.ts'])
  })

  it.each(SHORTCUTS)('%s starts a Run when nothing has focus', async (_, keys) => {
    await padWithCode(referenceSolution)
    expect(document.activeElement).toBe(document.body)

    await userEvent.keyboard(keys)

    await pollRun(testRows).toEqual(ALL_PASSED)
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

    await pollRun(testRows).toEqual(ALL_PASSED)
    expect(runs).toBe(1)
  })

  it('does nothing until the compiler is ready, not even in the editor', async () => {
    mountPad({ ...runner, prepare: () => new Promise(() => {}) })
    await clickFirstLine()

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}')

    expect(testOutputLine('Run to see results').element()).toBeVisible()
    expect(status().element().textContent).toBe('')
    expect(editorText()).toBe(jsu1.starter['solution.ts'])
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
    await pollRun(testRows).toEqual(ALL_PASSED)
  })
})

describe('JSU-1 in the pad', () => {
  it('opens with the starter in the editor', async () => {
    mountPad()

    await expect.element(editorInput()).toBeInTheDocument()
    expect(editorText()).toBe(jsu1.starter['solution.ts'])
  })

  it('shows eight failed rows and "0 of 8 passed" when the starter is run', async () => {
    await padReadyToRun()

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

    await pollRun(testRows).toEqual(ALL_PASSED)
    expect(testOutputLine('8 of 8 passed').element()).toBeVisible()
  })
})

describe('the test output panel', () => {
  it('says "Run to see results" before the first Run', () => {
    mountPad()

    expect(testOutputLine('Run to see results').element()).toBeVisible()
  })

  it('labels the test in progress "running", and the ones waiting their turn not at all', async () => {
    await padWithCode(STUCK_DEBOUNCE, quickRunner)

    press('Run')

    const [first, ...rest] = SHOWN_NAMES
    await pollRun(testRows).toEqual([[first, 'running'], ...rest.map((name) => [name])])
  })

  it('labels the test the cutoff stopped "cut off" and the later ones "not run"', async () => {
    await padWithCode(STUCK_DEBOUNCE, quickRunner)

    press('Run')

    const [first, ...rest] = SHOWN_NAMES
    await pollRun(testRows)
      .toEqual([[first, 'cut off'], ...rest.map((name) => [name, 'not run'])])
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
    await pollRun(testRows).toContainEqual([SHOWN_NAMES[0], 'failed', message, detail])
    const colourOf = (text: string) =>
      getComputedStyle(testOutputLine(text).first().element()).color
    expect(colourOf(message)).toBe(themeColour('text-text'))
    expect(colourOf(detail)).toBe(themeColour('text-muted'))
  })

  it('shows no detail when a test failed because code threw, and then where in the file it threw', async () => {
    const code = `
      export function debounce() {
        throw new TypeError('x is broken')
      }
    `
    await padWithCode(code)

    press('Run')

    const { line, column } = frameAt(code, 'new TypeError')
    await pollRun(testRows)
      .toEqual(
        SHOWN_NAMES.map((name) => [
          name,
          'failed',
          'TypeError: x is broken',
          `solution.ts:${line}:${column}`,
        ]),
      )
  })

  it('never shows a line of the hidden test', async () => {
    await padReadyToRun()
    press('Run')
    await expect.element(testOutputLine('0 of 8 passed')).toBeVisible()

    // Short lines, such as a closing bracket, could turn up in any text.
    const sourceLines = jsu1.hiddenTestSource
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 15)
    expect(sourceLines.length).toBeGreaterThan(50)
    const shown = padContainer().innerHTML + padContainer().textContent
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

    await pollRun(testRows).toHaveLength(SHOWN_NAMES.length)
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
  it('shows in the console as an ungrouped error entry with its place in the file, and every test still passes', async () => {
    const code = `${referenceSolution}\nsetTimeout(() => { throw new TypeError('from a timer') }, 0)`
    await padWithCode(code)

    press('Run')

    const { line, column } = frameAt(code, 'new TypeError')
    await pollRun(consoleLines)
      .toEqual([`TypeError: from a timer\nsolution.ts:${line}:${column}`])
    expect(consoleGroups()[0].heading).toBeNull()
    expect(getComputedStyle(consoleEntries()[0]).color).toBe(themeColour('text-fail'))
    await pollRun(testRows).toEqual(ALL_PASSED)
  })
})

describe('a syntax error', () => {
  it('shows in the console as an error entry with file, line and column, and the Run ends', async () => {
    await padWithCode('const ok = 1\nconst broken = = 2')

    press('Run')

    // The text after the position is esbuild's own; see runner.browser.test.ts.
    await pollRun(consoleLines).toEqual(['solution.ts:2:16: Unexpected "="'])
    expect(getComputedStyle(consoleEntries()[0]).color).toBe(themeColour('text-fail'))
    expect(status().element().textContent).toBe('Did not compile')
    openTab('Test output')
    expect(
      testOutputLine('Tests did not run: your code did not compile.').element(),
    ).toBeVisible()
  })
})

describe('a file without the export the hidden test imports', () => {
  it('shows in the console as an error entry against the file, with no line or column', async () => {
    await padWithCode(`function debounce() {}`)

    press('Run')

    await pollRun(consoleLines).toEqual(['solution.ts: No export named debounce.'])
    expect(status().element().textContent).toBe('Did not compile')
    const line =
      'Tests did not run: your file is missing an export the tests import. The console names it.'
    openTab('Test output')
    expect(testOutputLine(line).element()).toBeVisible()
  })
})

describe('a file that throws while loading', () => {
  it('shows the error in the console as an error entry, and the sandbox stays live', async () => {
    const code = `${referenceSolution}\nconsole.log('before the throw'); throw new TypeError('x is broken')`
    await padWithCode(code)

    press('Run')

    const { line, column } = frameAt(code, 'new TypeError')
    await pollRun(consoleLines)
      .toEqual(['before the throw', `TypeError: x is broken\nsolution.ts:${line}:${column}`])
    expect(getComputedStyle(consoleEntries()[1]).color).toBe(themeColour('text-fail'))
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    openTab('Test output')
    expect(
      testOutputLine('Tests did not run: your file threw an error while loading.').element(),
    ).toBeVisible()
  })

  // Each line is what String() gives the thrown value in JavaScript. A value that is not an
  // error object has no frames.
  it.each([
    [`throw new Error()`, 'Error', 'new Error'],
    [`throw 'only a string'`, 'only a string', null],
  ])('shows %s as "%s"', async (thrown, text, marker) => {
    const code = `${referenceSolution}\n${thrown}`
    await padWithCode(code)

    press('Run')

    const frame = marker && frameAt(code, marker)
    const frames = frame ? `\nsolution.ts:${frame.line}:${frame.column}` : ''
    await pollRun(consoleLines).toEqual([text + frames])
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

  it('says the file was still running or paused when it had not finished loading', async () => {
    await padWithCode(`${referenceSolution}\n${DEFINE_GET_STUCK}\ngetStuck()`, quickRunner)

    press('Run')

    await expect.element(status()).toHaveTextContent(STILL_LOADING_STATUS)
    expect(
      testOutputLine(
        'Tests did not run: your file did not finish loading before the sandbox was stopped.',
      ).element(),
    ).toBeVisible()
    expect(sandboxes()).toHaveLength(0)
  })

  it('still shows a log made just before the file got stuck', async () => {
    await padWithCode(`${referenceSolution}\n${DEFINE_GET_STUCK}\nconsole.log('before')\ngetStuck()`, quickRunner)

    press('Run')

    await expect.element(status()).toHaveTextContent(STILL_LOADING_STATUS)
    expect(consoleLines()).toEqual(['before'])
  })
})

describe('a Debug Run', () => {
  it('runs as a Run does but has no cutoff, and says so', async () => {
    // Under the short cutoff: an ordinary Run of this would be stopped at 500 ms.
    await padWithCode(`${referenceSolution}\nconsole.log('done')`, quickRunner)

    press('Debug')

    await expect.element(status()).toHaveTextContent(DEBUG_RUN_STATUS)
    await pollRun(testRows).toEqual(ALL_PASSED)
    await wait(800)
    expect(status().element().textContent).toBe(DEBUG_RUN_STATUS)
    expect(consoleLines()).toEqual(['done'])
    expect(sandboxes()).toHaveLength(1)
  })

  it('shows Stop while its sandbox is alive, and Stop removes it at once', async () => {
    await padWithCode(`${referenceSolution}\nsetInterval(() => console.log('tick'), 5)`)

    press('Debug')
    await expect.element(stopButton()).toBeVisible()
    await pollRun(consoleLines).toContain('tick')

    press('Stop')

    expect(status().element().textContent).toBe('Stopped by you')
    expect(sandboxes()).toHaveLength(0)
    expect(stopButton().query()).toBeNull()
    const heard = consoleLines().length
    await wait(40)
    expect(consoleLines()).toHaveLength(heard)
  })

  it('shows no Stop when its code did not compile', async () => {
    await padWithCode('const broken = = 2')

    press('Debug')

    await expect.element(status()).toHaveTextContent('Did not compile')
    expect(stopButton().query()).toBeNull()
  })

  it('shows no Stop during an ordinary Run', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('done')`)

    press('Run')
    expect(stopButton().query()).toBeNull()

    await expect.element(status()).toHaveTextContent(LIVE_STATUS)
    expect(stopButton().query()).toBeNull()
  })

  it.each<[string, () => unknown, string]>([
    ['an ordinary Run', () => press('Run'), LIVE_STATUS],
    ['the Run shortcut', () => userEvent.keyboard('{Control>}{Enter}{/Control}'), LIVE_STATUS],
    ['another Debug Run', () => press('Debug'), DEBUG_RUN_STATUS],
  ])('is discarded by %s', async (_, startNext, nextStatus) => {
    await padWithCode(`${referenceSolution}\nconsole.log('loaded')`)
    press('Debug')
    await pollRun(consoleLines).toEqual(['loaded'])

    await startNext()

    await pollRun(consoleLines).toEqual(['loaded'])
    await expect.element(status()).toHaveTextContent(nextStatus)
    expect(sandboxes()).toHaveLength(1)
    expect(stopButton().query() !== null).toBe(nextStatus === DEBUG_RUN_STATUS)
  })

  it('labels the test it was stopped in "stopped" and the later ones "not run", and adds no line', async () => {
    await padWithCode(STUCK_DEBOUNCE)
    press('Debug')
    const [first, ...rest] = SHOWN_NAMES
    await pollRun(testRows).toEqual([[first, 'running'], ...rest.map((name) => [name])])

    press('Stop')

    const rows = [[first, 'stopped'], ...rest.map((name) => [name, 'not run'])]
    expect(testRows()).toEqual(rows)
    // Every line of the panel: its summary, then the rows.
    const lines = testOutputPanel()
      .getByRole('paragraph')
      .elements()
      .map((line) => line.textContent)
    expect(lines).toEqual(['0 of 8 passed', ...rows.flat()])
  })
})

describe('a sandbox that does not start', () => {
  it('says the sandbox did not start, not that the file did not finish loading', async () => {
    await padWithCode(referenceSolution, neverStartingRunner)

    press('Run')

    await expect.element(status()).toHaveTextContent('The sandbox did not start. Press Run to try again.')
    expect(testOutputLine('Tests did not run: the sandbox did not start.').element()).toBeVisible()
    expect(sandboxes()).toHaveLength(0)
  })
})

describe('the Clear button', () => {
  it('empties the console and leaves the test output panel alone', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('one'); console.log('two')`)
    press('Run')
    await pollRun(consoleLines).toEqual(['one', 'two'])
    await pollRun(testRows).toEqual(ALL_PASSED)

    openTab('Console')
    press('Clear')

    expect(consoleLines()).toEqual([])
    expect(testRows()).toEqual(ALL_PASSED)
  })
})
