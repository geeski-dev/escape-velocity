import { describe, expect, it } from 'vitest'
import type { CompileError, RunEvent } from '../runner/runner'
import { afterEvent, NO_RUN, RUN_PRESSED } from './runView'

const STARTED: RunEvent = { type: 'started' }
const LOADED: RunEvent = { type: 'loaded' }
const PLAN: RunEvent = { type: 'plan', tests: ['adds'] }
const TESTS_DONE: RunEvent = { type: 'tests done' }
const STOPPED: RunEvent = { type: 'stopped' }
const LOAD_ERROR: RunEvent = {
  type: 'load error',
  error: { name: 'TypeError', message: 'x is broken', frames: [] },
}

/** What the pad shows once Run is pressed and these events have arrived. */
const viewAfter = (...events: RunEvent[]) => events.reduce(afterEvent, RUN_PRESSED)

const entriesAfter = (...events: RunEvent[]) => viewAfter(...events).entries

// The states are the spec's ("What the panels show", "Run control and status").
describe('the status', () => {
  it('is idle before the first Run', () => {
    expect(NO_RUN.status).toBe('idle')
  })

  it.each<[string, string, RunEvent[]]>([
    ['loading', 'Run is pressed', []],
    ['loading', 'the sandbox starts', [STARTED]],
    ['testing', 'the file has loaded', [STARTED, LOADED]],
    ['testing', 'the plan arrives', [STARTED, LOADED, PLAN]],
    [
      'testing',
      'a test reports',
      [STARTED, LOADED, PLAN, { type: 'test', name: 'adds', result: 'passed' }],
    ],
    ['live', 'the tests are done', [STARTED, LOADED, PLAN, TESTS_DONE]],
    ['live', 'the file threw while loading', [STARTED, LOAD_ERROR]],
    ['didNotCompile', 'the code did not compile', [{ type: 'compile error', errors: [] }]],
    ['stoppedWhileLoading', 'the cutoff comes before the file has loaded', [STARTED, STOPPED]],
    ['stopped', 'the cutoff comes during the tests', [STARTED, LOADED, PLAN, STOPPED]],
    ['stopped', 'the cutoff comes after the tests', [STARTED, LOADED, PLAN, TESTS_DONE, STOPPED]],
    ['stopped', 'the cutoff comes after a load error', [STARTED, LOAD_ERROR, STOPPED]],
  ])('is "%s" once %s', (status, _, events) => {
    expect(viewAfter(...events).status).toBe(status)
  })
})

describe('the console entries', () => {
  it('are the console calls, in the order they arrive', () => {
    expect(
      entriesAfter(
        STARTED,
        { type: 'console', level: 'log', text: 'one', testName: null },
        LOADED,
        { type: 'console', level: 'warn', text: 'two', testName: null },
      ),
    ).toEqual([
      { level: 'log', text: 'one' },
      { level: 'warn', text: 'two' },
    ])
  })

  it.each<[string, CompileError, string]>([
    [
      'the file, line and column',
      { file: 'solution.ts', position: { line: 2, column: 16 }, text: 'Unexpected "="' },
      'solution.ts:2:16: Unexpected "="',
    ],
    [
      'the file alone when it has no position',
      { file: 'solution.ts', position: null, text: 'no such export' },
      'solution.ts: no such export',
    ],
    [
      'only its text when it has no file',
      { file: null, position: null, text: 'The compiler failed' },
      'The compiler failed',
    ],
  ])('show a compile error with %s', (_, error, text) => {
    expect(entriesAfter({ type: 'compile error', errors: [error] })).toEqual([
      { level: 'error', text },
    ])
  })

  it('show a load error on one line', () => {
    expect(entriesAfter(STARTED, LOAD_ERROR)).toEqual([
      { level: 'error', text: 'TypeError: x is broken' },
    ])
  })

  it('show an uncaught error on one line', () => {
    const error = { name: 'Error', message: 'from a timer', frames: [] }
    expect(entriesAfter(STARTED, LOADED, { type: 'uncaught', error })).toEqual([
      { level: 'error', text: 'Error: from a timer' },
    ])
  })

  it("show each test's result as one plain line", () => {
    const failed = { type: 'test', result: 'failed', error: null } as const
    expect(
      entriesAfter(
        { type: 'test', name: 'adds', result: 'passed' },
        { ...failed, name: 'subtracts', message: 'was off by one', detail: 'expected 1 to equal 2' },
        { ...failed, name: 'divides', message: 'Error: no', detail: null },
      ),
    ).toEqual([
      { level: 'log', text: 'passed: adds' },
      { level: 'log', text: 'failed: subtracts — was off by one (expected 1 to equal 2)' },
      { level: 'log', text: 'failed: divides — Error: no' },
    ])
  })
})
