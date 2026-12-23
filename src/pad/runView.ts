/**
 * The Run view: turns the runner's events into what the pad shows of a Run.
 * Ticket 09 adds the tests panel to it.
 */
import { errorLine } from '../runner/runError'
import type { CompileError, ConsoleLevel, RunEvent, TestEvent } from '../runner/runner'

export type RunStatus =
  | 'idle'
  | 'loading'
  | 'testing'
  | 'didNotCompile'
  | 'live'
  | 'stopped'
  | 'stoppedWhileLoading'

export interface ConsoleEntry {
  level: ConsoleLevel
  text: string
}

export interface RunView {
  status: RunStatus
  entries: ConsoleEntry[]
}

/** Before the first Run. */
export const NO_RUN: RunView = { status: 'idle', entries: [] }

/** From the moment Run is pressed until the Run's first event. */
export const RUN_PRESSED: RunView = { status: 'loading', entries: [] }

/** What the pad shows once a Run's event has arrived. */
export function afterEvent(view: RunView, event: RunEvent): RunView {
  const { status, entries } = view
  switch (event.type) {
    case 'compile error':
      return {
        status: 'didNotCompile',
        entries: [...entries, ...event.errors.map(compileErrorEntry)],
      }
    case 'console':
      return { status, entries: [...entries, { level: event.level, text: event.text }] }
    case 'uncaught':
      return { status, entries: [...entries, { level: 'error', text: errorLine(event.error) }] }
    case 'load error':
      // Live after a throw too: the sandbox outlives it, so timers the file had already set still report.
      return {
        status: 'live',
        entries: [...entries, { level: 'error', text: errorLine(event.error) }],
      }
    case 'loaded':
      return { status: 'testing', entries }
    case 'test':
      return { status, entries: [...entries, testEntry(event)] }
    case 'tests done':
      return { status: 'live', entries }
    case 'stopped':
      // Still "loading" means neither "loaded" nor "load error" came: the file was stuck.
      return { status: status === 'loading' ? 'stoppedWhileLoading' : 'stopped', entries }
    case 'started':
    case 'plan':
      return view
  }
}

/**
 * A compile error as the console shows it: `solution.ts:2:16: Unexpected "="`,
 * with as much of the place as the error has.
 */
function compileErrorEntry({ file, position, text }: CompileError): ConsoleEntry {
  const place = file && position ? `${file}:${position.line}:${position.column}` : file
  return { level: 'error', text: place ? `${place}: ${text}` : text }
}

/** Temporary, until the tests panel lands (ticket 09): one test's result as one plain line. */
function testEntry(event: TestEvent): ConsoleEntry {
  if (event.result === 'passed') return { level: 'log', text: `passed: ${event.name}` }
  const detail = event.detail ? ` (${event.detail})` : ''
  return { level: 'log', text: `failed: ${event.name} — ${event.message}${detail}` }
}
