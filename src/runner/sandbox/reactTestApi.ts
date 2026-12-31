/**
 * What `pad:test` gives the hidden tests of a `react-ts` problem beside `test`, `expect` and
 * `clock`, and what the React runtime does around each test. It runs inside the sandbox.
 */
import type { Clock } from '@sinonjs/fake-timers'
import {
  act,
  cleanup,
  render as renderWithOptions,
  type RenderResult,
} from '@testing-library/react'
import { userEvent, type UserEvent } from '@testing-library/user-event'
import type { ReactNode } from 'react'
import type { TestHooks } from './testApi'

export { screen, within } from '@testing-library/react'
export { act }

/**
 * Renders into the sandbox's page, always in StrictMode (question bank §0.5). It takes no options,
 * so a hidden test can't turn that off.
 */
export function render(ui: ReactNode): RenderResult {
  return renderWithOptions(ui, { reactStrictMode: true })
}

/** The user of the test in progress. */
let currentUser: UserEvent | undefined

/** Drives the page as a person would. Each test gets a fresh one, so this passes every use on to it. */
export const user = new Proxy({} as UserEvent, {
  get(_, property) {
    if (!currentUser) {
      throw new Error('There is no user here. It is there only while a test runs.')
    }
    return Reflect.get(currentUser, property)
  },
})

/** What this module puts on the sandbox's window. */
const globals = globalThis as {
  /** React warns about an update outside `act` only while this is true. */
  IS_REACT_ACT_ENVIRONMENT?: boolean
  jest?: { advanceTimersByTime(ms: number): void }
}

export const reactTestHooks: TestHooks = {
  startTests() {
    globals.IS_REACT_ACT_ENVIRONMENT = true
  },
  cleanUp: cleanup,
  startTest(installed) {
    if (!installed) {
      currentUser = userEvent.setup()
      return undefined
    }
    const clock = movedInAct(installed)
    // After each step, user-event and React Testing Library wait on a timer, which would never
    // fire on a clock that stands still. The first moves the clock on by the function it is
    // given, the second only by a global `jest` (docs/runner-spike-notes.md, "What broke along
    // the way", item 3).
    currentUser = userEvent.setup({ advanceTimers: (ms) => clock.tickAsync(ms) })
    globals.jest = { advanceTimersByTime: (ms) => void clock.tick(ms) }
    return clock
  },
  endTest() {
    currentUser = undefined
    delete globals.jest
  },
  endTests() {
    // Off, or a timer the last test left behind would log a warning about a finished test.
    globals.IS_REACT_ACT_ENVIRONMENT = false
  },
}

/** The clock's methods that run what is waiting on it: timers, frames and microtasks. */
const MOVES = [
  'tick',
  'tickAsync',
  'jump',
  'next',
  'nextAsync',
  'runAll',
  'runAllAsync',
  'runMicrotasks',
  'runToFrame',
  'runToLast',
  'runToLastAsync',
] as const satisfies (keyof Clock)[]

/**
 * The same clock, but each move is made inside `act`: React shows what the timers changed before
 * the move returns, and doesn't warn about an update outside `act`. React holds those changes until
 * the move is over, so an effect that starts the next timer needs a move of its own.
 */
function movedInAct(clock: Clock): Clock {
  return new Proxy(clock, {
    get(target, property) {
      const value: unknown = Reflect.get(target, property)
      if (!(MOVES as readonly unknown[]).includes(property)) return value
      return (...args: unknown[]) => inAct(() => (value as (...args: unknown[]) => unknown)(...args))
    },
  })
}

/** Calls `move` inside `act` and returns what it returned: a promise, if it returned one. */
function inAct(move: () => unknown): unknown {
  let returned: unknown
  const acted = act(() => (returned = move()) as Promise<unknown>)
  return returned instanceof Promise ? Promise.resolve(acted).then(() => returned) : returned
}
