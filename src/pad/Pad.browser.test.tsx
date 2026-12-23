import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import '../theme.css'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/solution.ts?raw'
import { TEST_NAMES } from '../problems/JSU-1/testNames'
import { createRunner, type Runner } from '../runner/runner'
import { wait } from '../runner/testHelpers'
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

// The pad runs its text box against JSU-1. Most tests here start from `referenceSolution`,
// so that all its hidden tests pass.

/** The lines the pad prints for JSU-1's hidden tests when they all pass. */
const ALL_PASSED = TEST_NAMES.map((name) => `passed: ${name}`)

let root: Root | undefined
let container: HTMLElement | undefined

/** Mounts the pad and returns once its first render is in the document. */
function mountPad(padRunner = runner) {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  flushSync(() => root?.render(<Pad runner={padRunner} />))
}

function unmountPad() {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
}

afterEach(unmountPad)

const codeBox = () => page.getByRole('textbox', { name: 'Code' })
const runButton = () => page.getByRole('button', { name: 'Run' })
const status = () => page.getByRole('status')
const padConsole = () => page.getByRole('log', { name: 'Console' })

/** The text of each console entry, in the order shown. */
const consoleLines = () => Array.from(padConsole().element().children, (entry) => entry.textContent)

/** The colour the theme gives a text utility such as `text-fail`. */
function themeColour(className: string) {
  const probe = document.createElement('span')
  probe.className = className
  document.body.append(probe)
  const colour = getComputedStyle(probe).color
  probe.remove()
  return colour
}

/** Types code into a mounted pad and waits until it can run. */
async function padWithCode(code: string, padRunner = runner) {
  mountPad(padRunner)
  await userEvent.fill(codeBox(), code)
  await expect.element(runButton()).toBeEnabled()
}

/** Clicks and returns once React has rendered the result, before any Run event can arrive. */
function press(name: string) {
  const button = page.getByRole('button', { name }).element() as HTMLButtonElement
  flushSync(() => button.click())
}

describe('the pad shell', () => {
  it('shows a text box, a Run control and a console area', async () => {
    mountPad()

    await expect.element(codeBox()).toBeVisible()
    await expect.element(runButton()).toBeVisible()
    await expect.element(padConsole()).toBeVisible()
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
    await userEvent.fill(
      codeBox(),
      `${referenceSolution}
       console.log('hello from the pad'); setTimeout(() => console.log('and later'), 30)`,
    )
    await expect.element(runButton()).toBeEnabled()

    press('Run')
    expect(status().element()).toHaveTextContent('Running…')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    await expect.poll(consoleLines).toEqual(['hello from the pad', ...ALL_PASSED, 'and later'])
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
    // The tests' lines are log entries, so they add no sixth colour.
    await expect
      .poll(consoleLines)
      .toEqual(['a log', 'some info', 'a warning', 'an error', 'a debug line', ...ALL_PASSED])

    const colours = Array.from(
      padConsole().element().children,
      (entry) => getComputedStyle(entry).color,
    )
    expect(new Set(colours).size).toBe(5)
  })

  it('clears the console at once when Run is pressed, and discards the earlier Run', async () => {
    await padWithCode(`${referenceSolution}\nsetInterval(() => console.log('tick'), 5)`)
    press('Run')
    await expect.poll(consoleLines).toContain('tick')

    await userEvent.fill(
      codeBox(),
      `${referenceSolution}\nsetTimeout(() => console.log('second Run'), 40)`,
    )
    press('Run')
    expect(consoleLines()).toEqual([])

    await expect.poll(consoleLines).toEqual([...ALL_PASSED, 'second Run'])
  })

  it('removes its sandbox when the pad goes away', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('here')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['here', ...ALL_PASSED])
    expect(document.querySelectorAll('iframe')).toHaveLength(1)

    unmountPad()

    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
})

describe('JSU-1 in the pad', () => {
  it('opens with the starter in the text box', () => {
    mountPad()

    expect(codeBox().element()).toHaveValue(jsu1.starter)
  })

  it('prints one failed line for each hidden test when the starter is run', async () => {
    mountPad()
    await expect.element(runButton()).toBeEnabled()

    press('Run')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(consoleLines().map((line) => line.split(' — ')[0])).toEqual(
      TEST_NAMES.map((name) => `failed: ${name}`),
    )
  })

  it('prints one passed line for each hidden test for the reference solution', async () => {
    await padWithCode(referenceSolution)

    press('Run')

    await expect.poll(consoleLines).toEqual(ALL_PASSED)
  })

  it('prints the message and the detail of a failed assertion', async () => {
    // No debouncing at all.
    await padWithCode(`
      export function debounce(fn: () => void) {
        return fn
      }
    `)

    press('Run')

    // The detail in brackets is chai's own text; see runner.hiddenTests.browser.test.ts.
    await expect
      .poll(consoleLines)
      .toContain(
        `failed: ${TEST_NAMES[0]} — fired before \`wait\` ms had passed since the last call (expected 3 to equal +0)`,
      )
  })

  it('prints a failed line with no brackets when there is no detail', async () => {
    await padWithCode(`
      export function debounce() {
        throw new TypeError('x is broken')
      }
    `)

    press('Run')

    await expect
      .poll(consoleLines)
      .toEqual(TEST_NAMES.map((name) => `failed: ${name} — TypeError: x is broken`))
  })
})

describe('a syntax error', () => {
  it('shows in the console as an error entry with file, line and column, and the Run ends', async () => {
    await padWithCode('const ok = 1\nconst broken = = 2')

    press('Run')

    // The text after the position is esbuild's own; see runner.browser.test.ts.
    await expect.poll(consoleLines).toEqual(['solution.ts:2:16: Unexpected "="'])
    const [entry] = padConsole().element().children
    expect(getComputedStyle(entry).color).toBe(themeColour('text-fail'))
    expect(status().element().textContent).toBe('Did not compile')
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
    const [, entry] = padConsole().element().children
    expect(getComputedStyle(entry).color).toBe(themeColour('text-fail'))
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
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
    expect(consoleLines()).toEqual(['done', ...ALL_PASSED])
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
    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
})

describe('the Clear button', () => {
  it('empties the console', async () => {
    await padWithCode(`${referenceSolution}\nconsole.log('one'); console.log('two')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['one', 'two', ...ALL_PASSED])

    press('Clear')

    expect(consoleLines()).toEqual([])
  })
})
