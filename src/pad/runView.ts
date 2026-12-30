/**
 * The Run view: turns the runner's events into what the pad shows of a Run, in
 * its status line, its console and its test output, and in the labels of their
 * two tabs. Also says when an event opens one of those tabs (spec, "What the
 * panels show").
 */
import { OUTPUT_CAPPED_NOTICE } from '../console/outputCap'
import { errorLine } from '../runner/errorLine'
import type { CompileError, ConsoleLevel, RunError, RunEvent, TestEvent } from '../runner/runner'

export type RunStatus =
  | 'idle'
  | 'loading'
  | 'testing'
  | 'didNotCompile'
  | 'live'
  | 'stopped'
  | 'stoppedWhileLoading'
  | 'didNotStart'
  | 'debugging'
  | 'stoppedByYou'

export interface ConsoleEntry {
  level: ConsoleLevel
  text: string
  /** Shown under the text: where in the user's file the entry's error was, as `solution.ts:3:9`. */
  frames: string[]
}

/** Entries that arrived one after another, all logged during the same test or all during none. */
export interface ConsoleGroup {
  /** The test they were logged during, shown as their heading. Null for ungrouped entries. */
  testName: string | null
  entries: ConsoleEntry[]
}

export type TestLabel = 'passed' | 'failed' | 'running' | 'cut off' | 'stopped' | 'not run'

/** One hidden test, as a row of the test output panel. */
export interface TestRow {
  name: string
  /** "running" while the test is in progress. Null while it waits its turn. */
  label: TestLabel | null
  /** Why it failed. Null unless it did. */
  message: string | null
  /** A failed assertion's expected and actual values. */
  detail: string | null
  /**
   * Shown after the message and detail: where in the user's file the test's error was thrown, as
   * `solution.ts:3:9`. Empty unless the test failed because code threw.
   */
  frames: string[]
}

/** What the test output panel shows. */
export type TestOutputView =
  /**
   * Why there are no rows. Empty while the Run hasn't got as far as its tests. The summary is
   * "Did not run" when the tests did not, and empty otherwise.
   */
  | { type: 'message'; text: string; summary: string }
  /** The rows are in the plan's order. The summary reads "5 of 8 passed". */
  | { type: 'results'; summary: string; rows: TestRow[] }

/** The bottom panel's tabs, by the title each one shows. */
export type BottomTab = 'Console' | 'Test output'

export interface RunView {
  /** Whether this is a Debug Run: one with no cutoff, which lasts until the user stops it. */
  debug: boolean
  status: RunStatus
  testOutput: TestOutputView
  /** In the order the entries arrived. A test that logs again after an ungrouped entry has a second group. */
  consoleGroups: ConsoleGroup[]
}

/** Before the first Run. */
export const NO_RUN: RunView = {
  debug: false,
  status: 'idle',
  testOutput: { type: 'message', text: 'Run to see results', summary: '' },
  consoleGroups: [],
}

/** From the moment Run is pressed until the Run's first event. */
export const RUN_PRESSED: RunView = {
  debug: false,
  status: 'loading',
  testOutput: { type: 'message', text: '', summary: '' },
  consoleGroups: [],
}

/** From the moment Debug is pressed until the Debug Run's first event. */
export const DEBUG_RUN_PRESSED: RunView = { ...RUN_PRESSED, debug: true }

/**
 * What the pad shows once the user has pressed Stop, which only a Debug Run has.
 * The panel gets no line of its own: only its unfinished rows change.
 */
export function afterStop(view: RunView): RunView {
  return {
    ...view,
    status: 'stoppedByYou',
    testOutput: withRows(view.testOutput, (rows) => labelUnfinished(rows, 'stopped')),
  }
}

/** What the pad shows once a Run's event has arrived. */
export function afterEvent(view: RunView, event: RunEvent): RunView {
  switch (event.type) {
    case 'compile error':
      return withEntries(
        {
          ...view,
          // Still "did not compile" when only an export is missing: the line below says which.
          status: 'didNotCompile',
          testOutput: didNotRun(
            event.errors.length > 0 && event.errors.every(({ missingExport }) => missingExport)
              ? 'your file is missing an export the tests import. The console names it.'
              : 'your code did not compile.',
          ),
        },
        null,
        event.errors.map(compileErrorEntry),
      )
    case 'console':
      return withEntries(view, event.testName, [
        { level: event.level, text: event.text, frames: frameLines(event.error) },
      ])
    case 'load error':
      // Live after a throw too: the sandbox outlives it, so timers the file had already set still report.
      return withEntries(
        {
          ...view,
          status: statusWhileAlive(view, 'live'),
          testOutput: didNotRun('your file threw an error while loading.'),
        },
        null,
        [errorEntry(event.error)],
      )
    case 'loaded':
      return { ...view, status: statusWhileAlive(view, 'testing') }
    case 'plan':
      return {
        ...view,
        testOutput: results(withTestInProgress(event.tests.map((name) => testRow(name, null)))),
      }
    case 'test':
      return {
        ...view,
        testOutput: withRows(view.testOutput, (rows) =>
          withTestInProgress(rows.map((row) => (row.name === event.name ? reportedRow(event) : row))),
        ),
      }
    case 'uncaught':
      return withEntries(view, null, [errorEntry(event.error)])
    case 'output capped':
      return withEntries(view, null, [{ level: 'warn', text: OUTPUT_CAPPED_NOTICE, frames: [] }])
    case 'tests done':
      return { ...view, status: statusWhileAlive(view, 'live') }
    case 'stopped':
      // Still "loading" means neither "loaded" nor "load error" came: the file was stuck.
      if (view.status === 'loading') {
        return {
          ...view,
          status: 'stoppedWhileLoading',
          testOutput: didNotRun('your file did not finish loading before the sandbox was stopped.'),
        }
      }
      return {
        ...view,
        status: 'stopped',
        testOutput: withRows(view.testOutput, (rows) => labelUnfinished(rows, 'cut off')),
      }
    case 'started':
      // An ordinary Run stays "loading" until its file has loaded.
      return view.debug ? { ...view, status: 'debugging' } : view
    case 'did not start':
      // Not the user's file: its sandbox never came up, so none of it ran.
      return { ...view, status: 'didNotStart', testOutput: didNotRun('the sandbox did not start.') }
  }
}

/**
 * The bottom panel's open tab once a Run's event has arrived: Test output when there are results
 * to see, and Console when an error means there will be none. Nothing else switches it.
 */
export function tabAfterEvent(open: BottomTab, event: RunEvent): BottomTab {
  switch (event.type) {
    case 'plan':
      return 'Test output'
    case 'compile error':
    case 'load error':
      return 'Console'
    default:
      return open
  }
}

function didNotRun(reason: string): TestOutputView {
  return { type: 'message', text: `Tests did not run: ${reason}`, summary: 'Did not run' }
}

function results(rows: TestRow[]): TestOutputView {
  return { type: 'results', summary: `${passedCount(rows)} of ${rows.length} passed`, rows }
}

const passedCount = (rows: TestRow[]) => rows.filter((row) => row.label === 'passed').length

/** The panel with its rows changed. A panel that shows a message has none to change. */
function withRows(panel: TestOutputView, change: (rows: TestRow[]) => TestRow[]): TestOutputView {
  return panel.type === 'results' ? results(change(panel.rows)) : panel
}

function testRow(name: string, label: TestLabel | null): TestRow {
  return { name, label, message: null, detail: null, frames: [] }
}

function reportedRow(event: TestEvent): TestRow {
  if (event.result === 'passed') return testRow(event.name, 'passed')
  const { name, message, detail, error } = event
  return { name, label: 'failed', message, detail, frames: frameLines(error) }
}

/**
 * Whether a row's message is the hidden test's own wording: the message it gave
 * `expect`. A failed assertion has a detail only when the runner found that
 * message at the start of chai's text and cut it off, and a test that threw never
 * has one.
 *
 * Any other message holds text from the user's code. A test that threw shows the
 * error's name and message. An assertion with no noted message shows chai's whole
 * text, with the user's values in it.
 */
export function hasNotedMessage({ message, detail }: TestRow): boolean {
  return message !== null && detail !== null
}

/**
 * What Test output's tab says beside its title: the passed count, as "5/8", or "Did not run".
 * Empty while there is neither.
 */
export function testOutputLabel(panel: TestOutputView): string {
  return panel.type === 'results'
    ? `${passedCount(panel.rows)}/${panel.rows.length}`
    : panel.summary
}

/**
 * How many error entries the console holds, as "1 error" or "3 errors". Empty when it holds
 * none. Console's tab shows it, so that a compile or load error is never hidden: not by the
 * other tab, and not by a collapsed panel.
 */
export function consoleErrorSummary(groups: ConsoleGroup[]): string {
  const errors = groups
    .flatMap(({ entries }) => entries)
    .filter((entry) => entry.level === 'error').length
  if (errors === 0) return ''
  return errors === 1 ? '1 error' : `${errors} errors`
}

/**
 * The status of a Run whose sandbox is alive. A Debug Run's is "debugging" throughout,
 * for as long as its sandbox lives: from "started" until the user stops it.
 */
function statusWhileAlive(view: RunView, status: RunStatus): RunStatus {
  return view.debug ? 'debugging' : status
}

/**
 * The rows with the test in progress labelled "running". Tests run in order from the
 * plan on, so it is the first without a result. None is once every test has reported.
 */
function withTestInProgress(rows: TestRow[]): TestRow[] {
  const inProgress = rows.findIndex((row) => row.label === null)
  return rows.map((row, index) => (index === inProgress ? testRow(row.name, 'running') : row))
}

/** At the end of a Run: the test in progress gets `label`, and the ones after it "not run". */
function labelUnfinished(rows: TestRow[], label: 'cut off' | 'stopped'): TestRow[] {
  return rows.map((row) => {
    if (row.label === 'running') return testRow(row.name, label)
    return row.label === null ? testRow(row.name, 'not run') : row
  })
}

/**
 * The view with entries added to the end of its console. They join the last
 * group if it is the same test's, or if both they and it belong to no test.
 */
function withEntries(view: RunView, testName: string | null, added: ConsoleEntry[]): RunView {
  const last = view.consoleGroups.at(-1)
  if (last?.testName !== testName) {
    return { ...view, consoleGroups: [...view.consoleGroups, { testName, entries: added }] }
  }
  const grown = { testName, entries: [...last.entries, ...added] }
  return { ...view, consoleGroups: [...view.consoleGroups.slice(0, -1), grown] }
}

function errorEntry(error: RunError): ConsoleEntry {
  return { level: 'error', text: errorLine(error), frames: frameLines(error) }
}

/** Each frame of an error, as the pad shows it: `solution.ts:3:9`. None when there is no error. */
function frameLines(error: RunError | null): string[] {
  return error?.frames.map((frame) => placeText(frame.file, frame)) ?? []
}

/** A place in a file as the pad shows it, a frame or a compile error's: `solution.ts:3:9`. */
function placeText(file: string, { line, column }: { line: number; column: number }): string {
  return `${file}:${line}:${column}`
}

/**
 * A compile error as the console shows it: `solution.ts:2:16: Unexpected "="`,
 * with as much of the place as the error has.
 */
function compileErrorEntry({ file, position, text }: CompileError): ConsoleEntry {
  const place = file && position ? placeText(file, position) : file
  return { level: 'error', text: place ? `${place}: ${text}` : text, frames: [] }
}
