/** What the mounted-pad tests share. Nothing in the app imports this. */
import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, beforeEach, expect } from 'vitest'
import { page, type Locator } from 'vitest/browser'
import '../theme.css'
import { jsu1 } from '../problems/JSU-1/problem'
import { TEST_NAMES } from '../problems/JSU-1/testNames'
import type { Problem } from '../problems/problem'
import { createRunner, type RunEvent, type Runner } from '../runner/runner'
import { NEVER_ALIVE_DOCUMENT, SHORT_START_LIMIT_MS, TEST_START_LIMIT_MS } from '../runner/testHelpers'
import { monaco } from './monaco'
import { Pad } from './Pad'

const appRunner = createRunner()

/**
 * The app's runner under the tests' start limit, which the pad never sets. `pollRun`'s
 * wait is built from that limit, so a Run a test waits on has ended before the wait does.
 */
export const runner: Runner = {
  prepare: () => appRunner.prepare(),
  run: (input, listener) => appRunner.run({ ...input, startLimitMs: TEST_START_LIMIT_MS }, listener),
}

/**
 * The same runner with a short cutoff, so a test sees a Run through to its stop
 * without waiting 5 seconds. The pad's status still says "5 s": it never sets the
 * cutoff of an ordinary Run. A Debug Run keeps the none the pad gives it.
 */
export const quickRunner: Runner = {
  prepare: () => runner.prepare(),
  run: (input, listener) =>
    runner.run({ ...input, cutoffMs: input.cutoffMs === null ? null : 500 }, listener),
}

const neverAlive = createRunner({ sandboxDocument: NEVER_ALIVE_DOCUMENT })

/**
 * A runner whose sandbox never comes alive, with a short start limit, so a test
 * sees a Run end as "did not start" without waiting the app's 10 seconds.
 */
export const neverStartingRunner: Runner = {
  prepare: () => neverAlive.prepare(),
  run: (input, listener) => neverAlive.run({ ...input, startLimitMs: SHORT_START_LIMIT_MS }, listener),
}

/** A runner that sends only the events a test tells it to, so that a test can stop between two. */
export function scriptedRunner() {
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

/** Text as the pad shows it: its code and bold spans without their marks. */
export const asShown = (text: string) => text.replaceAll('`', '').replaceAll('**', '')

/** The names of JSU-1's hidden tests as the pad shows them, in order. */
export const SHOWN_NAMES = TEST_NAMES.map(asShown)

/** JSU-1's rows in the test output panel when every hidden test passes. */
export const ALL_PASSED = SHOWN_NAMES.map((name) => [name, 'passed'])

let root: Root | undefined
let container: HTMLElement | undefined
let mountedRunner = runner
let mountedProblem = jsu1

/**
 * Call at the top of a file of mounted-pad tests. Each test then starts in a window as wide
 * as a small laptop's, and its pad is taken away afterwards. Vitest's own default is a
 * phone's 414 px, where the layout isn't designed and the editor has little width. The draft
 * a test leaves goes too, so that the next pad opens with the starter.
 */
export function setUpPadTests() {
  beforeEach(() => page.viewport(1280, 800))
  afterEach(() => {
    unmountPad()
    localStorage.clear()
  })
}

/** Mounts the pad, on JSU-1 unless given another problem, and returns once its first render is in the document. */
export function mountPad(padRunner = runner, problem: Problem = jsu1) {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  mountedRunner = padRunner
  mountedProblem = problem
  renderPad()
}

/** Renders the mounted pad again as it is. */
export function renderPad() {
  flushSync(() => root?.render(<Pad runner={mountedRunner} problem={mountedProblem} />))
}

export function unmountPad() {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
}

/** The element the mounted pad is rendered into. */
export function padContainer() {
  if (!container) throw new Error('No pad is mounted')
  return container
}

/** The element Monaco takes typing from. It has focus when the editor does. */
export const editorInput = () => page.getByRole('textbox', { name: 'Code' })
export const runButton = () => page.getByRole('button', { name: 'Run' })
export const debugButton = () => page.getByRole('button', { name: 'Debug' })
export const stopButton = () => page.getByRole('button', { name: 'Stop' })
export const status = () => page.getByRole('status')

// The three boxes the pad is made of, under its top row.
export const sidePanel = () => page.getByRole('region', { name: 'Side panel' })
export const editorPanel = () => page.getByRole('region', { name: 'Editor' })
export const bottomPanel = () => page.getByRole('region', { name: 'Bottom panel' })

// What each tab of the side panel and the bottom panel opens. These are found while their tab is
// closed too, so that a test can read what one holds. Only `toBeVisible` says that it shows.
const tabContent = (title: string) => page.getByRole('tabpanel', { name: title, includeHidden: true })
export const problemPanel = () => tabContent('Problem')
export const filesPanel = () => tabContent('Files')
export const consolePanel = () => tabContent('Console')
export const testOutputPanel = () => tabContent('Test output')

/** A tab of the side panel or the bottom panel. A label adds to its name, after the title. */
export const tab = (title: string) => page.getByRole('tab', { name: new RegExp(`^${title}`) })

/** What a tab says: its title, then its label if it has one. */
export const tabText = (title: string) => tab(title).element().textContent

/** What the bottom panel's open tab says: its title, then its label if it has one. */
export const bottomTabText = () =>
  bottomPanel().getByRole('tab', { selected: true }).element().textContent

/** The editor's tabs, one for each file, in the order shown. */
export const editorTabs = () =>
  editorPanel()
    .getByRole('tab')
    .elements()
    .map((each) => ({
      file: each.textContent,
      open: each.getAttribute('aria-selected') === 'true',
    }))

/** Opens a file in the editor, with a real click on its tab. */
export async function openEditorTab(fileName: string) {
  await editorPanel().getByRole('tab', { name: fileName, exact: true }).click()
}

/** Opens a tab and returns once React has rendered it, before any Run event can arrive. */
export function openTab(title: string) {
  flushSync(() => (tab(title).element() as HTMLButtonElement).click())
}

/** Where a part of the pad is on the page, and its size. */
export const box = (part: Locator) => part.element().getBoundingClientRect()

/** The list of entries inside the console, without its title. Found while its tab is closed too. */
export const consoleLog = () => page.getByRole('log', { name: 'Console', includeHidden: true })

/** The line of the test output panel that says exactly this. */
export const testOutputLine = (text: string) => testOutputPanel().getByText(text, { exact: true })

/**
 * What each row of the test output panel says, piece by piece: name, label, message, detail,
 * then each frame of what the test threw.
 */
export const testRows = () =>
  testOutputPanel()
    .getByRole('listitem', { includeHidden: true })
    .elements()
    .map((row) =>
      page
        .elementLocator(row)
        .getByRole('paragraph', { includeHidden: true })
        .elements()
        .map((piece) => piece.textContent),
    )

/** The console's groups in the order shown: each one's heading, if it has one, and its entries. */
export const consoleGroups = () =>
  Array.from(consoleLog().element().children, (group) => ({
    heading: group.querySelector('h3')?.textContent ?? null,
    entries: Array.from(group.querySelectorAll('div')),
  }))

export const consoleEntries = () => consoleGroups().flatMap(({ entries }) => entries)

/** The text of each console entry, in the order shown. An error's frames follow it, a line each. */
export const consoleLines = () => consoleEntries().map((entry) => entry.textContent)

/** What an open part of the pad shows as inline code, in the order shown. */
export const codeIn = (part: Locator) =>
  part
    .getByRole('code')
    .elements()
    .map((code) => code.textContent)

/** The colour the theme gives a text utility such as `text-fail`. */
export function themeColour(className: string) {
  const probe = document.createElement('span')
  probe.className = className
  document.body.append(probe)
  const colour = getComputedStyle(probe).color
  probe.remove()
  return colour
}

/** Monaco's undo: Cmd+Z on a Mac and Ctrl+Z elsewhere, such as CI's Linux. */
export const UNDO = '{ControlOrMeta>}z{/ControlOrMeta}'

/** The mounted pad's editor, through Monaco's own API. */
export const mountedEditor = () => monaco.editor.getEditors()[0]

export const editorText = () => mountedEditor().getValue()

/**
 * Puts the cursor in the first line of the editor's code, with a real click. It clicks the whole
 * line, never a word in it: a word has an element of its own only once Monaco has coloured the
 * line, which it does when the page is idle. After a window resize Chromium can stop telling the
 * tab that it is idle, for every later test file in that tab too, and the word may never come.
 */
export async function clickFirstLine() {
  await expect.element(editorInput()).toBeInTheDocument()
  const [firstLine] = editorText().split('\n')
  await editorPanel().getByText(firstLine).click()
  await expect.element(editorInput()).toHaveFocus()
}

/**
 * Replaces what is in a mounted pad's editor, in one edit. It goes through Monaco's API
 * because typed code would set off the editor's own help, such as closing brackets.
 */
export async function fillEditor(code: string) {
  // Not `toBeVisible`: the element Monaco takes its input from can have no width.
  await expect.element(editorInput()).toBeInTheDocument()
  mountedEditor().setValue(code)
}

/** Mounts a pad, on JSU-1 unless given another problem, and waits until its editor is there. */
export async function padWithEditor(problem: Problem = jsu1) {
  mountPad(runner, problem)
  await expect.element(editorInput()).toBeInTheDocument()
}

/** Mounts a pad and waits until it can run. Its editor holds the starter, or a saved draft. */
export async function padReadyToRun() {
  mountPad()
  await expect.element(runButton()).toBeEnabled()
}

/** Mounts a pad with code in its editor and waits until it can run. */
export async function padWithCode(code: string, padRunner = runner) {
  await padOnProblem(jsu1, code, padRunner)
}

/** Mounts a pad on a problem, with code in its editor, and waits until it can run. */
export async function padOnProblem(problem: Problem, code: string, padRunner = runner) {
  mountPad(padRunner, problem)
  await fillEditor(code)
  await expect.element(runButton()).toBeEnabled()
}

/** Clicks and returns once React has rendered the result, before any Run event can arrive. */
export function press(name: string) {
  const button = page.getByRole('button', { name }).element() as HTMLButtonElement
  flushSync(() => button.click())
}
