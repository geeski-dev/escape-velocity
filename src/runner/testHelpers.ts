/** What the runner's and the pad's tests share. Nothing in the app imports this. */
import { beforeAll, expect } from 'vitest'
import {
  CUTOFF_MS,
  type CompileError,
  type ConsoleLevel,
  type FileTexts,
  type Frame,
  type RunEvent,
  type RunHandle,
  type Runner,
  type RunProblem,
} from './runner'
import { buildSandboxDocument } from './sandbox/sandboxDocument'

/**
 * The start limit the runner's tests run under. Shorter than the app's, so that a
 * Run whose sandbox never comes alive, then a whole cutoff, still end inside
 * Vitest's 15-second limit for a browser test. A healthy sandbox has started in
 * under 1 s in every measure so far (ticket 21).
 */
export const TEST_START_LIMIT_MS = 5_000

/**
 * How long a test waits for a Run's events: its sandbox's start, then a whole
 * cutoff, and a margin. A Run that hangs is stopped at its cutoff, well inside
 * this, so a test waiting on it fails by showing "stopped".
 */
export const RUN_WAIT_MS = TEST_START_LIMIT_MS + CUTOFF_MS + 1_000

/** `expect.poll` under `RUN_WAIT_MS`, for an event a Run emits on its way. */
export const pollRun = <T>(read: () => T) => expect.poll(read, { timeout: RUN_WAIT_MS })

/** A sandbox document with no runtime, so the sandbox never says it is alive. */
export const NEVER_ALIVE_DOCUMENT = buildSandboxDocument('')

/**
 * A start limit for a Run whose sandbox is not going to say it is alive in time,
 * so its test sees "did not start" without waiting out a real limit.
 */
export const SHORT_START_LIMIT_MS = 300

export const DID_NOT_START: RunEvent = { type: 'did not start' }

export const LOADED: RunEvent = { type: 'loaded' }

export const STOPPED: RunEvent = { type: 'stopped' }

/**
 * The window sizes the test sandbox's placement is checked at, as width and height: the size it
 * is drawn at, the width where the pad's layout changes, one smaller than both and one larger.
 */
export const PLACEMENT_WINDOW_SIZES: [number, number][] = [
  [1280, 800],
  [1182, 800],
  [900, 600],
  [1700, 1000],
]

/** Every iframe on the page now. Those are the runner's sandboxes, unless a test adds its own. */
export const sandboxes = () => document.querySelectorAll('iframe')

/** The file the tests' problems import, where a test gives no other. */
const SOLUTION_FILE = 'solution.ts'

/** The user's files when there is only the one the tests' problems import: `solution.ts`. */
export const oneFile = (code: string): FileTexts => ({ [SOLUTION_FILE]: code })

/** A problem with no tests: its hidden test only loads the user's file. */
export const NO_TESTS: RunProblem = {
  hiddenTestSource: `import './solution'`,
  requires: [],
  allowedImports: [],
  stack: 'ts',
}

export const TESTS_DONE: RunEvent = { type: 'tests done' }

/** What follows "loaded" when the problem has no tests. */
export const NO_TESTS_RAN: RunEvent[] = [{ type: 'plan', tests: [] }, TESTS_DONE]

/**
 * A console call that was not given an Error alone. It carries the name of a
 * test only if one was in progress.
 */
export const logged = (
  level: ConsoleLevel,
  text: string,
  testName: string | null = null,
): RunEvent => ({ type: 'console', level, text, testName, error: null })

/** A `console.log` call that was not given an Error alone. */
export const log = (text: string, testName: string | null = null) => logged('log', text, testName)

/**
 * Where `marker` appears in the code of a user's file, as a frame: line and column
 * counted from 1, in characters, as an editor shows them. A test puts its marker where
 * Chromium places the frame: the `new` of `new Error`, or the start of a call.
 */
export function frameAt(code: string, marker: string, file = SOLUTION_FILE): Frame {
  const index = code.indexOf(marker)
  if (index < 0 || code.includes(marker, index + 1)) {
    throw new Error(`The marker ${marker} must appear exactly once`)
  }
  const before = code.slice(0, index).split('\n')
  return { file, line: before.length, column: before.at(-1)!.length + 1 }
}

/**
 * Code that defines `getStuck()`, for the top of a file that gets stuck. Calling it
 * loops until 1.5 s after the file loaded, at least a second past the cutoffs its tests
 * run under, so to a Run it is a loop that never ends. It does end, because Chromium
 * keeps a removed sandbox's process for about 10 s, and an endless loop would keep a
 * core busy all that time (ticket 15, Notes, "The stuck-sandbox leak").
 *
 * The clock is saved as the file loads: inside a hidden test `performance.now` can be
 * the fake one, which stands still while the loop runs.
 */
export const DEFINE_GET_STUCK = `
  const realNow = performance.now.bind(performance)
  const stuckUntil = realNow() + 1_500
  function getStuck() { while (realNow() < stuckUntil) {} }
`

/** What each hidden test reported: its name, then "passed" or why it failed. */
export const results = (events: RunEvent[]) =>
  events
    .filter((event) => event.type === 'test')
    .map((event) => [event.name, event.result === 'passed' ? 'passed' : event.message])

/** The text of each console call, in order. */
export const consoleTexts = (events: RunEvent[]) =>
  events.filter((event) => event.type === 'console').map((event) => event.text)

export const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** After one of these, a Run emits nothing more that a test waits for. */
const RUN_ENDS: RunEvent['type'][] = ['compile error', 'did not start', 'tests done', 'stopped']

/**
 * After one of these, a Run of a problem has no results left to report: at its end, or
 * at a "load error", after which no test runs though the sandbox stays live to its cutoff.
 */
const RESULTS_ARE_IN: RunEvent['type'][] = [...RUN_ENDS, 'load error']

/**
 * Makes one Run of the problem with no tests and returns what it emitted up to
 * the event that says its results are in. It then discards the Run, whose sandbox
 * may still be live, so anything later is lost. It waits for that event, where
 * `expect.poll` would give up after a second: a page's first Run can take longer.
 */
export function runUntilResultsAreIn(runner: Runner, code: string) {
  return new Promise<RunEvent[]>((resolve) => {
    const events: RunEvent[] = []
    const input = { files: oneFile(code), ...NO_TESTS, startLimitMs: TEST_START_LIMIT_MS }
    const handle = runner.run(input, (event) => {
      events.push(event)
      if (!RESULTS_ARE_IN.includes(event.type)) return
      handle.discard()
      resolve(events)
    })
  })
}

/**
 * The one use of Playwright's DevTools session here. Its own types come with Node's, which the
 * app's type-check keeps out.
 */
interface DevToolsSession {
  send(method: 'Page.bringToFront'): Promise<unknown>
}

/**
 * Starts Runs for one test file and keeps their handles, so the file's
 * `afterEach` can discard every Run a test made. Call it at the top of the file:
 * it also makes one Run before the file's first test, so that no test waits for
 * what only a page's first Run does. That is a whole Run and not just
 * `prepare()`, because the first compile and the first sandbox are each slower
 * than loading the compiler.
 */
export function trackRuns(runner: Runner) {
  let handles: RunHandle[] = []

  beforeAll(async () => {
    // Vitest runs file after file in one browser page. A real Tab key in an earlier file can have
    // taken focus out of the page, to the browser's own controls. `focus()` in a sandbox then sends
    // no event, and user-event types without React hearing it. Only this brings focus back.
    // Imported here because a Node test uses this file too, and can't load it.
    const { cdp } = await import('vitest/browser')
    await (cdp() as DevToolsSession).send('Page.bringToFront')
    expect(await runUntilResultsAreIn(runner, '')).toContainEqual(TESTS_DONE)
  })

  /**
   * Starts a Run of the user's files against a problem, under the tests' start
   * limit, and collects what it emits. `files` given as code alone is the one file
   * `solution.ts`.
   * Tests of the cutoff pass a short one, and tests of a Debug Run pass null for none.
   * `ended` resolves at the Run's own end: "tests done", "stopped", "did not
   * start" or "compile error".
   */
  function start(files: string | FileTexts, problem: RunProblem = NO_TESTS, cutoffMs?: number | null) {
    const events: RunEvent[] = []
    let end = () => {}
    const ended = new Promise<void>((resolve) => (end = resolve))
    const input = {
      files: typeof files === 'string' ? oneFile(files) : files,
      ...problem,
      cutoffMs,
      startLimitMs: TEST_START_LIMIT_MS,
    }
    const handle = runner.run(input, (event) => {
      events.push(event)
      if (RUN_ENDS.includes(event.type)) end()
    })
    handles.push(handle)
    return { events, handle, ended }
  }

  return {
    start,

    /**
     * Starts a Run and returns what it emitted, once its tests are done. It waits for
     * the Run's own end, so a Run that hangs fails here by showing "stopped". If no end
     * comes within `RUN_WAIT_MS`, it fails by showing what did.
     */
    async runToTestsDone(files: string | FileTexts, problem?: RunProblem) {
      const { events, ended } = start(files, problem)
      await Promise.race([ended, wait(RUN_WAIT_MS)])
      expect(events).toContainEqual(TESTS_DONE)
      return events
    },

    /**
     * Runs the user's files against a problem that must not compile. Returns the
     * compile errors, having checked that they are all the Run emitted and that no
     * sandbox was made.
     */
    async compileErrors(files: string | FileTexts, problem: RunProblem): Promise<CompileError[]> {
      const { events } = start(files, problem)
      await pollRun(() => events).not.toHaveLength(0)

      // A Run emits "compile error" in place of making a sandbox, so that event alone, with no
      // iframe on the page, means none was made.
      expect(events).toEqual([{ type: 'compile error', errors: expect.any(Array) }])
      expect(sandboxes()).toHaveLength(0)
      const [event] = events
      return event.type === 'compile error' ? event.errors : []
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
