/** What the runner's and the pad's tests share. Nothing in the app imports this. */
import { expect } from 'vitest'
import type { RunEvent, RunHandle, Runner, RunProblem } from './runner'

/** A problem with no tests: its hidden test only loads the user's file. */
export const NO_TESTS: RunProblem = {
  hiddenTestSource: `import './solution'`,
  requires: [],
  allowedImports: [],
}

export const TESTS_DONE: RunEvent = { type: 'tests done' }

/** A `console.log` call. It carries the name of a test only if one was in progress. */
export const log = (text: string, testName: string | null = null): RunEvent => ({
  type: 'console',
  level: 'log',
  text,
  testName,
})

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/**
 * Starts Runs for one test file and keeps their handles, so the file's
 * `afterEach` can discard every Run a test made.
 */
export function trackRuns(runner: Runner) {
  let handles: RunHandle[] = []

  /**
   * Starts a Run of the user's code against a problem and collects what it
   * emits. Tests of the cutoff pass a short one.
   */
  function start(code: string, problem: RunProblem = NO_TESTS, cutoffMs?: number) {
    const events: RunEvent[] = []
    const handle = runner.run({ code, ...problem, cutoffMs }, (event) => events.push(event))
    handles.push(handle)
    return { events, handle }
  }

  return {
    start,

    /** Starts a Run and returns what it emitted, once its tests are done. */
    async runToTestsDone(code: string, problem?: RunProblem) {
      const { events } = start(code, problem)
      await expect.poll(() => events).toContainEqual(TESTS_DONE)
      return events
    },

    /** Keeps the handle of a Run a test started itself, to be discarded with the rest. */
    keep(handle: RunHandle) {
      handles.push(handle)
    },

    discardRuns() {
      for (const handle of handles) handle.discard()
      handles = []
    },
  }
}
