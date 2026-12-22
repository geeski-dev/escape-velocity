/**
 * The test API given to hidden tests, which import it as `pad:test`
 * (`testApiModule.d.ts`). It runs inside the sandbox, as part of the runtime.
 */
import { install, type Clock } from '@sinonjs/fake-timers'
import { AssertionError, config, expect as chaiExpect } from 'chai'
import { errorLine, runError } from '../runError'
import type { Capability, TestEvent, TestOutcome } from '../runner'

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

// Held before any user code runs, so a file that replaces `MessageChannel` can't stall the tests.
const RealMessageChannel = window.MessageChannel

/**
 * Lets what the sandbox has posted reach the page. Chromium hands the page a
 * sandbox's messages only once the running script yields, so a test stuck in a
 * loop would otherwise take "plan" and every earlier result with it.
 *
 * The yield is a message to itself and not a `setTimeout`, because a browser may
 * slow the timers of a tab in the background, and a slow yield before every test
 * could carry a Run past the cutoff. That risk is an inference: nobody measured
 * it here.
 */
function untilThePageHasHeard(): Promise<void> {
  return new Promise((resolve) => {
    const { port1, port2 } = new RealMessageChannel()
    port1.onmessage = () => {
      port1.close()
      resolve()
    }
    port2.postMessage(null)
  })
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
  report: (event: TestEvent) => void,
): Promise<void> {
  for (const { name, fn } of [...registered]) {
    await untilThePageHasHeard()
    const outcome = await outcomeOf(fn, requires.includes('clock'))
    report({ type: 'test', name, ...outcome })
  }
}

/** Runs one test, under a fake clock of its own when the problem requires one. */
async function outcomeOf(fn: RegisteredTest['fn'], withClock: boolean): Promise<TestOutcome> {
  notedMessage = undefined
  try {
    if (withClock) installedClock = install()
    await fn()
  } catch (thrown) {
    if (thrown instanceof AssertionError) return failedAssertion(thrown.message)
    const error = runError(thrown)
    return { result: 'failed', message: errorLine(error), detail: null, error }
  } finally {
    installedClock?.uninstall()
    installedClock = undefined
  }
  return { result: 'passed' }
}

/**
 * chai throws one string: the assertion's own message, then `: `, then its
 * account of what was expected and found. The noted message says where to cut.
 */
function failedAssertion(text: string): TestOutcome {
  const ownMessage = `${notedMessage}: `
  if (notedMessage && text.startsWith(ownMessage)) {
    const detail = text.slice(ownMessage.length)
    return { result: 'failed', message: notedMessage, detail, error: null }
  }
  return { result: 'failed', message: text, detail: null, error: null }
}
