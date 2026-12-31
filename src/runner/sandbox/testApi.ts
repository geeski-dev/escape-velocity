/**
 * The test API given to hidden tests, which import it as `pad:test`
 * (`testApiModule.d.ts`). It runs inside the sandbox, as part of the runtime.
 */
import { install, type Clock } from '@sinonjs/fake-timers'
import { AssertionError, config, expect as chaiExpect } from 'chai'
import { errorLine } from '../errorLine'
import { isInstance, runError } from '../runError'
import type { Capability } from '../runner'
import { failedAssertion } from './failedAssertion'
import type { SandboxTestEvent } from './protocol'

// chai cuts a value at 40 characters by default. 0 turns that off, so a detail shows whole values.
config.truncateThreshold = 0

interface RegisteredTest {
  name: string
  fn: () => void | Promise<void>
}

const registered: RegisteredTest[] = []

/** Registers a test. No `describe`, no hooks. */
export function test(name: string, fn: () => void | Promise<void>): void {
  registered.push({ name, fn })
}

/** The name of the test in progress. Null before the tests, between them and after them. */
let nameInProgress: string | null = null

export function nameOfTestInProgress(): string | null {
  return nameInProgress
}

/** The message given to the latest `expect` call of the test in progress. */
let notedMessage: string | undefined

/**
 * chai's `expect`, passed straight through. The message is noted on the way,
 * because chai's error holds it only as the start of one longer string.
 */
export const expect: typeof chaiExpect = Object.assign(
  (value: unknown, message?: string) => {
    notedMessage = message
    return chaiExpect(value, message)
  },
  { fail: chaiExpect.fail },
)

/**
 * What the fake clock reads when a test starts. fake-timers would start it at 0,
 * and code that keeps `let last = 0` and asks whether enough time has passed
 * would then work on a real clock and fail here. A fixed date, not today's, so
 * that a test gives the same result in every Run.
 */
const CLOCK_START = Date.UTC(2026, 0, 1)

/** The fake clock of the test in progress. */
let installedClock: Clock | undefined

/** The fake clock. Each test gets a fresh one, so this passes every use on to the current one. */
export const clock = new Proxy({} as Clock, {
  get(_, property) {
    if (!installedClock) {
      throw new Error(
        'The fake clock is not installed. It is there only while a test runs, and only when the problem requires `clock`.',
      )
    }
    return Reflect.get(installedClock, property)
  },
})

// Held before any user code runs, so a file that replaces either can't stall the tests.
const RealMessageChannel = window.MessageChannel
const realPostMessage = MessagePort.prototype.postMessage

/**
 * Lets what the sandbox has posted reach the page. Chromium hands the page a
 * sandbox's window messages only once the running script yields, so a test stuck
 * in a loop would take "plan" and every earlier result with it. The sandbox now
 * reports on a port, which doesn't wait (ticket 15), so the yield before each test may no
 * longer be needed; nobody has checked a Run without it. The one before "tests done" is
 * needed: it lets every promise the last test left run its steps (`runtime.ts`).
 *
 * The yield is a message to itself and not a `setTimeout`, because a browser may
 * slow the timers of a tab in the background, and a slow yield before every test
 * could carry a Run past the cutoff. That risk is an inference: nobody measured
 * it here.
 */
export function untilThePageHasHeard(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new RealMessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    realPostMessage.call(port2, null)
  })
}

/** What a runtime does around the tests. The plain runtime has none of these. */
export interface TestHooks {
  /** Before the first test. */
  startTests(): void
  /**
   * Before each test, on the real timers: clears away what the last test left on the page. A
   * throw fails the test that was about to start, and the Run goes on to the one after it.
   */
  cleanUp(): void
  /** Before each test, after `cleanUp`. Given the test's clock, if it has one, returns the one it is to use. */
  startTest(installed: Clock | undefined): Clock | undefined
  /** After each test, passed or failed. */
  endTest(): void
  /** After the last test. */
  endTests(): void
}

/** The names of the registered tests, in the order they will run. */
export function registeredTests(): string[] {
  return registered.map(({ name }) => name)
}

/**
 * Runs the tests registered so far, in order, and reports each one as it finishes.
 * A test registered after this is called was not in the plan and does not run.
 */
export async function runTests(
  requires: Capability[],
  report: (event: SandboxTestEvent) => void,
  hooks?: TestHooks,
): Promise<void> {
  hooks?.startTests()
  for (const registeredTest of [...registered]) {
    await untilThePageHasHeard()
    report(await resultOf(registeredTest, requires.includes('clock'), hooks))
  }
  hooks?.endTests()
}

/** Runs one test, under a fake clock of its own when the problem requires one. */
async function resultOf(
  registeredTest: RegisteredTest,
  withClock: boolean,
  hooks: TestHooks | undefined,
): Promise<SandboxTestEvent> {
  const { name } = registeredTest
  notedMessage = undefined
  try {
    hooks?.cleanUp()
    if (withClock) installedClock = install({ now: CLOCK_START })
    if (hooks) installedClock = hooks.startTest(installedClock)
    await untilSettled(registeredTest)
  } catch (thrown) {
    if (isInstance(thrown, AssertionError)) {
      const { message, detail } = failedAssertion(thrown.message, notedMessage)
      return { type: 'test', name, result: 'failed', message, detail, error: null }
    }
    const error = runError(thrown)
    return { type: 'test', name, result: 'failed', message: errorLine(error), detail: null, error }
  } finally {
    hooks?.endTest()
    installedClock?.uninstall()
    installedClock = undefined
  }
  return { type: 'test', name, result: 'passed' }
}

/**
 * Calls a test's function and waits for it to settle. The test is in progress until then.
 *
 * Only a promise is awaited. Awaiting anything else would keep the test in progress
 * past its return, while microtasks it had queued run and log under its name.
 */
async function untilSettled({ name, fn }: RegisteredTest): Promise<void> {
  nameInProgress = name
  try {
    const returned = fn()
    if (isThenable(returned)) await returned
  } finally {
    nameInProgress = null
  }
}

function isThenable(value: unknown): value is PromiseLike<unknown> {
  return typeof (value as { then?: unknown } | null | undefined)?.then === 'function'
}
