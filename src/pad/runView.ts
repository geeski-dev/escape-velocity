/**
 * The Run view: turns the runner's events into what the pad shows of a Run, in
 * its status line, test output panel and console (spec, "What the panels show").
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

export type TestLabel = 'passed' | 'failed' | 'timed out' | 'not run'

/** One hidden test, as a row of the test output panel. */
export interface TestRow {
  name: string
  /** Null until the test has a result or the cutoff has come. */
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

export interface RunView {
  status: RunStatus
  testOutput: TestOutputView
  /** In the order the entries arrived. A test that logs again after an ungrouped entry has a second group. */
  consoleGroups: ConsoleGroup[]
}

/** Before the first Run. */
export const NO_RUN: RunView = {
  status: 'idle',
  testOutput: { type: 'message', text: 'Run to see results', summary: '' },
  consoleGroups: [],
}

/** From the moment Run is pressed until the Run's first event. */
export const RUN_PRESSED: RunView = {
  status: 'loading',
  testOutput: { type: 'message', text: '', summary: '' },
  consoleGroups: [],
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
        { ...view, status: 'live', testOutput: didNotRun('your file threw an error while loading.') },
        null,
        [errorEntry(event.error)],
      )
    case 'loaded':
      return { ...view, status: 'testing' }
    case 'plan':
      return { ...view, testOutput: results(event.tests.map((name) => testRow(name, null))) }
    case 'test':
      return {
        ...view,
        testOutput: withRows(view.testOutput, (rows) =>
          rows.map((row) => (row.name === event.name ? reportedRow(event) : row)),
        ),
      }
    case 'uncaught':
      return withEntries(view, null, [errorEntry(event.error)])
    case 'output capped':
      return withEntries(view, null, [{ level: 'warn', text: OUTPUT_CAPPED_NOTICE, frames: [] }])
    case 'tests done':
      return { ...view, status: 'live' }
    case 'stopped':
      // Still "loading" means neither "loaded" nor "load error" came: the file was stuck.
      if (view.status === 'loading') {
        return {
          ...view,
          status: 'stoppedWhileLoading',
          testOutput: didNotRun('your file did not finish loading before the sandbox was stopped.'),
        }
      }
      return { ...view, status: 'stopped', testOutput: withRows(view.testOutput, labelUnfinished) }
    case 'started':
      return view
    case 'did not start':
      // Not the user's file: its sandbox never came up, so none of it ran.
      return { ...view, status: 'didNotStart', testOutput: didNotRun('the sandbox did not start.') }
  }
}

function didNotRun(reason: string): TestOutputView {
  return { type: 'message', text: `Tests did not run: ${reason}`, summary: 'Did not run' }
}

function results(rows: TestRow[]): TestOutputView {
  const passed = rows.filter((row) => row.label === 'passed').length
  return { type: 'results', summary: `${passed} of ${rows.length} passed`, rows }
}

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
 * How many error entries the console holds, as "1 error" or "3 errors". Empty when it holds
 * none. A collapsed console shows it, so that it can't hide a compile or load error.
 */
export function consoleErrorSummary(groups: ConsoleGroup[]): string {
  const errors = groups
    .flatMap(({ entries }) => entries)
    .filter((entry) => entry.level === 'error').length
  if (errors === 0) return ''
  return errors === 1 ? '1 error' : `${errors} errors`
}

/** At the cutoff: tests run in order, so the first without a result is the one that was stopped. */
function labelUnfinished(rows: TestRow[]): TestRow[] {
  const stoppedAt = rows.findIndex((row) => row.label === null)
  return rows.map((row, index) =>
    row.label === null ? testRow(row.name, index === stoppedAt ? 'timed out' : 'not run') : row,
  )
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
