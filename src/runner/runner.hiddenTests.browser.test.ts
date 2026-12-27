import { afterEach, describe, expect, it } from 'vitest'
import { awaitingProblem } from './fixtures/awaitingProblem/problem'
import awaitingSolution from './fixtures/awaitingProblem/solution.ts?raw'
import { oneTestProblem } from './fixtures/oneTestProblem/problem'
import oneTestSolution from './fixtures/oneTestProblem/solution.ts?raw'
import { createRunner, type Frame, type RunEvent, type RunProblem, type TestEvent } from './runner'
import { DEFINE_GET_STUCK, frameAt, log, pollRun, trackRuns, wait } from './testHelpers'

const { start, runToTestsDone, discardRuns } = trackRuns(createRunner())

const plan = (...tests: string[]): RunEvent => ({ type: 'plan', tests })

const passed = (name: string): RunEvent => ({ type: 'test', name, result: 'passed' })

/** The text of each console call, in order. */
const consoleTexts = (events: RunEvent[]) =>
  events.filter((event) => event.type === 'console').map((event) => event.text)

/** The name of the one-test problem's test. */
const REMINDS = 'reminds once, an hour later'

const testEvents = (events: RunEvent[]) => events.filter((event) => event.type === 'test')

/** Runs the user's code against the one-test problem and returns what its test reported. */
async function reminderResult(code: string, problem = oneTestProblem): Promise<TestEvent> {
  const events = await runToTestsDone(code, problem)

  const reported = testEvents(events)
  expect(reported).toHaveLength(1)
  return reported[0]
}

afterEach(discardRuns)

describe('a Run of a problem', () => {
  it('emits "plan", a "test" for each test and "tests done", after "loaded"', async () => {
    const events = await runToTestsDone(oneTestSolution, oneTestProblem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan(REMINDS),
      passed(REMINDS),
      { type: 'tests done' },
    ])
  })

  it('runs every test, in the order registered, even after one fails', async () => {
    const threeTests: RunProblem = {
      hiddenTestSource: `
        import { expect, test } from 'pad:test'
        import './solution'

        test('an assertion fails', () => {
          expect(1, 'one was not two').to.equal(2)
        })
        test('code throws', () => {
          throw new RangeError('out of range')
        })
        test('nothing goes wrong', () => {})
      `,
      requires: [],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone('', threeTests)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan('an assertion fails', 'code throws', 'nothing goes wrong'),
      expect.objectContaining({ name: 'an assertion fails', result: 'failed' }),
      expect.objectContaining({ name: 'code throws', result: 'failed' }),
      passed('nothing goes wrong'),
      { type: 'tests done' },
    ])
  })

  it("evaluates the user's file once, however many tests there are", async () => {
    const twoTests: RunProblem = {
      hiddenTestSource: `
        import { test } from 'pad:test'
        import './solution'

        test('one', () => {})
        test('two', () => {})
      `,
      requires: [],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone(`console.log('evaluated')`, twoTests)

    expect(events).toEqual([
      { type: 'started' },
      log('evaluated'),
      { type: 'loaded' },
      plan('one', 'two'),
      passed('one'),
      passed('two'),
      { type: 'tests done' },
    ])
  })

  it('runs the tests in the plan and no others: one registered while they run is left out', async () => {
    const registersLate: RunProblem = {
      hiddenTestSource: `
        import { test } from 'pad:test'
        import './solution'

        test('registered while the file loads', () => {
          test('registered while the tests run', () => {})
        })
      `,
      requires: [],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone('', registersLate)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan('registered while the file loads'),
      passed('registered while the file loads'),
      { type: 'tests done' },
    ])
  })
})

describe('a test that returns a promise', () => {
  /** The name of the awaiting problem's test. */
  const GREETS = 'greets by name'

  it('passes once the promise has resolved', async () => {
    const events = await runToTestsDone(awaitingSolution, awaitingProblem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan(GREETS),
      passed(GREETS),
      { type: 'tests done' },
    ])
  })

  it('is waited for: an assertion that fails after the wait fails the test', async () => {
    // The awaiting problem requires no clock, so this is a real 20 ms.
    const events = await runToTestsDone(
      `
        export function greet() {
          return new Promise((resolve) => setTimeout(() => resolve('Hello'), 20))
        }
      `,
      awaitingProblem,
    )

    // The detail is chai 6.3.0's own text, as this test first saw it.
    expect(testEvents(events)).toEqual([
      {
        type: 'test',
        name: GREETS,
        result: 'failed',
        message: 'did not greet Ada by name',
        detail: "expected 'Hello' to equal 'Hello, Ada'",
        error: null,
      },
    ])
  })

  it('fails with the error when the promise rejects', async () => {
    const code = `
      export async function greet() {
        throw new TypeError('no such person')
      }
    `
    const events = await runToTestsDone(code, awaitingProblem)

    expect(testEvents(events)).toEqual([
      {
        type: 'test',
        name: GREETS,
        result: 'failed',
        message: 'TypeError: no such person',
        detail: null,
        error: {
          name: 'TypeError',
          message: 'no such person',
          frames: [frameAt(code, 'new TypeError')],
        },
      },
    ])
  })
})

describe('a failed assertion', () => {
  it("gives the assertion's own message, and the rest of chai's text as the detail", async () => {
    const result = await reminderResult(`
      export function remind(text: string, callback: (text: string) => void) {
        callback(text)
      }
    `)

    // chai 6.3.0 throws "reminded before the hour was up: expected 1 to equal +0". The spec
    // records that form ("Inside a Run"), checked on that version.
    expect(result).toEqual({
      type: 'test',
      name: REMINDS,
      result: 'failed',
      message: 'reminded before the hour was up',
      detail: 'expected 1 to equal +0',
      error: null,
    })
  })

  it('shows whole values in the detail, however long', async () => {
    const tail = ', then sit down again and carry on with the afternoon'
    const result = await reminderResult(`
      export function remind(text: string, callback: (text: string) => void) {
        setTimeout(() => callback(text + ${JSON.stringify(tail)}), 3_600_000)
      }
    `)

    // chai 6.3.0's own text, as this test first saw it. With chai's default shortening the
    // same failure read "expected [ Array(1) ] to deeply equal [ 'stand up' ]".
    expect(result).toEqual({
      type: 'test',
      name: REMINDS,
      result: 'failed',
      message: 'did not remind once, with its text, when the hour was up',
      detail: `expected [ 'stand up${tail}' ] to deeply equal [ 'stand up' ]`,
      error: null,
    })
  })
})

describe("a failed assertion whose text does not start with the latest expect call's message", () => {
  const problem: RunProblem = {
    hiddenTestSource: `
      import { expect, test } from 'pad:test'
      import './solution'

      test('no message was given', () => {
        expect(1).to.equal(2)
      })
      test('another expect call came in between', () => {
        const earlier = expect(1, 'first')
        expect(2, 'second').to.equal(2)
        earlier.to.equal(2)
      })
    `,
    requires: [],
    allowedImports: [],
    stack: 'ts',
  }

  it("gives the whole of chai's text as the message, and no detail", async () => {
    const events = await runToTestsDone('', problem)

    // Both texts are chai 6.3.0's own, as this test first saw them.
    expect(testEvents(events)).toEqual([
      {
        type: 'test',
        name: 'no message was given',
        result: 'failed',
        message: 'expected 1 to equal 2',
        detail: null,
        error: null,
      },
      {
        type: 'test',
        name: 'another expect call came in between',
        result: 'failed',
        message: 'first: expected 1 to equal 2',
        detail: null,
        error: null,
      },
    ])
  })
})

describe('a test that fails because code threw', () => {
  it("gives the error's name and message, no detail, and the error", async () => {
    const code = `
      export function remind() {
        throw new TypeError('x is broken')
      }
    `
    const result = await reminderResult(code)

    expect(result).toEqual({
      type: 'test',
      name: REMINDS,
      result: 'failed',
      message: 'TypeError: x is broken',
      detail: null,
      error: { name: 'TypeError', message: 'x is broken', frames: [frameAt(code, 'new TypeError')] },
    })
  })

  it('reports a thrown value that is not an error by its text', async () => {
    const result = await reminderResult(`
      export function remind() {
        throw { code: 7 }
      }
    `)

    // As the console would print the object, which is as Node prints it. The text is what the
    // local Node 24.15's `util.format` returned for `{ code: 7 }`, copied here on Dec 23 2026.
    expect(result).toEqual({
      type: 'test',
      name: REMINDS,
      result: 'failed',
      message: '{ code: 7 }',
      detail: null,
      error: { name: '', message: '{ code: 7 }', frames: [] },
    })
  })

  it.each([
    [
      'an error whose message throws when read',
      `Object.defineProperty(new Error(), 'message', { get() { throw new Error('no') } })`,
      'Error: [unprintable value]',
    ],
    [
      'a revoked proxy',
      `(() => { const { proxy, revoke } = Proxy.revocable({}, {}); revoke(); return proxy })()`,
      '[unprintable value]',
    ],
  ])('is reported, and the Run goes on, when what it threw is %s', async (_, thrown, message) => {
    const twoTests: RunProblem = {
      hiddenTestSource: `
        import { test } from 'pad:test'
        import { fail } from './solution'

        test('throws', () => fail())
        test('comes after', () => {})
      `,
      requires: [],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone(`export function fail() { throw ${thrown} }`, twoTests)

    expect(testEvents(events)).toEqual([
      expect.objectContaining({ name: 'throws', result: 'failed', message }),
      passed('comes after'),
    ])
  })
})

describe('the clock', () => {
  it('is not available unless the problem requires it', async () => {
    const result = await reminderResult(oneTestSolution, { ...oneTestProblem, requires: [] })

    expect(result).toMatchObject({
      result: 'failed',
      message:
        'Error: The fake clock is not installed. It is there only while a test runs, and only when the problem requires `clock`.',
    })
  })

  it('is fresh for each test: neither its time nor its timers carry over', async () => {
    const twoTests: RunProblem = {
      hiddenTestSource: `
        import { clock, test } from 'pad:test'
        import './solution'

        test('one', () => {
          console.log('the clock reads ' + Date.now())
          setTimeout(() => console.log('left over from the first test'), 1_000)
          clock.tick(500)
        })
        test('two', () => {
          console.log('the clock reads ' + Date.now())
          clock.tick(5_000)
        })
      `,
      requires: ['clock'],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone('', twoTests)

    const [inOne, inTwo, ...others] = consoleTexts(events)
    expect(inOne).toMatch(/^the clock reads \d+$/)
    expect(inTwo).toBe(inOne)
    expect(others).toEqual([])
  })

  it('starts at a present-day time, so code that counts from 0 sees that time has passed', async () => {
    const readsTheClock: RunProblem = {
      hiddenTestSource: `
        import { test } from 'pad:test'
        import { isDue } from './solution'

        test('reads the clock', () => {
          console.log('due: ' + isDue(60_000))
          console.log(new Date().toISOString())
        })
      `,
      requires: ['clock'],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone(
      `
        let last = 0
        export const isDue = (wait: number) => Date.now() - last >= wait
      `,
      readsTheClock,
    )

    // The same date in every Run, so a test that prints one always prints the same.
    expect(consoleTexts(events)).toEqual(['due: true', '2026-01-01T00:00:00.000Z'])
  })

  it('stays installed while a test awaits', async () => {
    const awaitsThenTicks: RunProblem = {
      hiddenTestSource: `
        import { clock, test } from 'pad:test'
        import './solution'

        test('awaits, then ticks', async () => {
          setTimeout(() => console.log('fired by the tick'), 3_600_000)
          await Promise.resolve()
          clock.tick(3_600_000)
        })
      `,
      requires: ['clock'],
      allowedImports: [],
      stack: 'ts',
    }
    const events = await runToTestsDone('', awaitsThenTicks)

    expect(consoleTexts(events)).toEqual(['fired by the tick'])
    expect(testEvents(events)).toEqual([passed('awaits, then ticks')])
  })

  // What `remind` does once it has logged: the one-test problem's test then passes, fails or throws.
  it.each([
    ['passed', `setTimeout(() => callback(text), 3_600_000)`],
    ['failed', `callback(text)`],
    ['threw', `throw new Error('broken')`],
  ])('is installed for a test and removed after it, when the test %s', async (_, ending) => {
    const { events } = start(
      `
        const realSetTimeout = setTimeout

        export function remind(text: string, callback: (text: string) => void) {
          console.log('in the test, real timers: ' + (setTimeout === realSetTimeout))
          ${ending}
        }

        // Set while the file loads, so it is a real timer: it fires after the test.
        setTimeout(() => {
          console.log('after the test, real timers: ' + (setTimeout === realSetTimeout))
        }, 30)
      `,
      oneTestProblem,
    )

    await pollRun(() => consoleTexts(events))
      .toEqual(['in the test, real timers: false', 'after the test, real timers: true'])
  })

  it('fails the test with the error when it cannot be installed, and the Run goes on', async () => {
    // fake-timers refuses to install over a `Date` marked as already fake. The error text is
    // its own, from `install` in @sinonjs/fake-timers 15.5.0.
    const events = await runToTestsDone(
      `
        Object.assign(Date, { isFake: true })

        export function remind() {}
      `,
      oneTestProblem,
    )

    const message = "Can't install fake timers twice on the same global object."
    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan(REMINDS),
      {
        type: 'test',
        name: REMINDS,
        result: 'failed',
        message: `TypeError: ${message}`,
        detail: null,
        error: { name: 'TypeError', message, frames: [] },
      },
      { type: 'tests done' },
    ])
  })
})

describe('a file that throws while loading', () => {
  it('gives a "load error" and no "plan"', async () => {
    const code = `${oneTestSolution}\nthrow new TypeError('x is broken')`
    const { events } = start(code, oneTestProblem)
    const loadError: RunEvent = {
      type: 'load error',
      error: { name: 'TypeError', message: 'x is broken', frames: [frameAt(code, 'new TypeError')] },
    }

    await pollRun(() => events).toContainEqual(loadError)
    await wait(40)

    expect(events).toEqual([{ type: 'started' }, loadError])
  })
})

describe('a console call', () => {
  const consoleEvents = (events: RunEvent[]) => events.filter((event) => event.type === 'console')

  /** A problem whose tests call `one` and `two` from the user's file, and return what they return. */
  const twoTests: RunProblem = {
    hiddenTestSource: `
      import { test } from 'pad:test'
      import { one, two } from './solution'

      test('first', () => one())
      test('second', () => two())
    `,
    requires: [],
    allowedImports: [],
    stack: 'ts',
  }

  it("carries a test's name while that test is in progress, and none before the tests", async () => {
    const events = await runToTestsDone(
      `
        console.log('while loading')
        export function one() { console.log('in one') }
        export function two() { console.log('in two') }
      `,
      twoTests,
    )

    expect(consoleEvents(events)).toEqual([
      log('while loading'),
      log('in one', 'first'),
      log('in two', 'second'),
    ])
  })

  it("carries a test's name until the promise the test returned settles", async () => {
    const events = await runToTestsDone(
      `
        const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))
        export async function one() {
          console.log('before the wait')
          await wait(20)
          console.log('after the wait')
        }
        export async function two() {
          await wait(20)
          console.log('about to reject')
          throw new Error('no')
        }
      `,
      twoTests,
    )

    expect(consoleEvents(events)).toEqual([
      log('before the wait', 'first'),
      log('after the wait', 'first'),
      log('about to reject', 'second'),
    ])
  })

  // The microtask runs as soon as the test's function has ended, ahead of anything the runner does next.
  it.each([
    ['returned', ''],
    ['returned a value that is not a promise', 'return 7'],
    ['thrown', `throw new Error('no')`],
  ])("carries no name once the test's function has %s", async (_, ending) => {
    const events = await runToTestsDone(
      `
        export function one() {
          queueMicrotask(() => console.log('after one'))
          ${ending}
        }
        export function two() {}
      `,
      twoTests,
    )

    expect(consoleEvents(events)).toEqual([log('after one')])
  })

  it('carries no name once the promise the test returned has settled', async () => {
    const events = await runToTestsDone(
      `
        export function one() {
          return new Promise<void>((resolve) => {
            setTimeout(() => {
              resolve()
              queueMicrotask(() => console.log('after one'))
            }, 10)
          })
        }
        export function two() {}
      `,
      twoTests,
    )

    expect(consoleEvents(events)).toEqual([log('after one')])
  })

  it('carries no name when a real timer makes it after the tests', async () => {
    const { events } = start(
      `
        export function one() { setTimeout(() => console.log('late'), 30) }
        export function two() {}
      `,
      twoTests,
    )

    await pollRun(() => events).toContainEqual(log('late'))
    expect(events.at(-2)).toEqual({ type: 'tests done' })
  })
})

describe('an error that nothing catches', () => {
  const uncaught = (name: string, message: string, frames: Frame[] = []): RunEvent => ({
    type: 'uncaught',
    error: { name, message, frames },
  })

  const uncaughtEvents = (events: RunEvent[]) => events.filter((event) => event.type === 'uncaught')

  /** One test that passes and one that fails, each waiting long enough for a stray error to arrive. */
  const passesThenFails: RunProblem = {
    hiddenTestSource: `
      import { expect, test } from 'pad:test'
      import { pause } from './solution'

      test('passes', async () => {
        await pause()
      })
      test('fails', async () => {
        await pause()
        expect(1, 'one was not two').to.equal(2)
      })
    `,
    requires: [],
    allowedImports: [],
    stack: 'ts',
  }

  const pause = `export const pause = () => new Promise((resolve) => setTimeout(resolve, 30))`

  // Each with the name and message it gives, and where its one frame is, if it has one.
  it.each([
    [
      'an error thrown in a real timer callback',
      `setTimeout(() => { throw new TypeError('from a timer') }, 5)`,
      ['TypeError', 'from a timer', 'new TypeError'],
    ],
    [
      'the error of a promise rejection that nothing handles',
      `setTimeout(() => { void Promise.reject(new RangeError('from a promise')) }, 5)`,
      ['RangeError', 'from a promise', 'new RangeError'],
    ],
    [
      'a thrown value that is not an error object',
      `setTimeout(() => { throw 'only a string' }, 5)`,
      ['', 'only a string', null],
    ],
  ] as const)(
    "gives \"uncaught\" and leaves every test's result as it was, when it is %s",
    async (_, stray, [name, message, marker]) => {
      const code = `${pause}\n${stray}`
      const expected = uncaught(name, message, marker ? [frameAt(code, marker)] : [])
      const without = await runToTestsDone(pause, passesThenFails)
      const events = await runToTestsDone(code, passesThenFails)

      expect(uncaughtEvents(without)).toEqual([])
      expect(uncaughtEvents(events)).toEqual([expected])
      // It arrived while the first test was in progress, before any result.
      expect(events.indexOf(uncaughtEvents(events)[0])).toBeLessThan(
        events.indexOf(testEvents(events)[0]),
      )
      expect(testEvents(events)).toEqual(testEvents(without))
      expect(testEvents(events)).toMatchObject([{ result: 'passed' }, { result: 'failed' }])
    },
  )

  it('gives "uncaught" after the tests too, while the sandbox is alive', async () => {
    const code = `${oneTestSolution}\nsetTimeout(() => { throw new Error('late') }, 30)`
    const { events } = start(code, oneTestProblem)

    await pollRun(() => events).toContainEqual(uncaught('Error', 'late', [frameAt(code, 'new Error')]))
    expect(events.at(-2)).toEqual({ type: 'tests done' })
  })

  it('is not one that a test threw: that fails the test', async () => {
    const events = await runToTestsDone(
      `export async function pause() { throw new Error('broken') }`,
      passesThenFails,
    )
    await wait(40)

    expect(uncaughtEvents(events)).toEqual([])
  })
})

describe('an infinite loop inside a test', () => {
  it('gives the "plan", then "stopped" at the cutoff, and the test never reports', async () => {
    const { events } = start(
      `
        ${DEFINE_GET_STUCK}
        export function remind() {
          getStuck()
        }
      `,
      oneTestProblem,
      300,
    )

    await pollRun(() => events).toContainEqual({ type: 'stopped' })
    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan(REMINDS),
      { type: 'stopped' },
    ])
  })

  it('still reports the tests that finished before it', async () => {
    const twoTests: RunProblem = {
      hiddenTestSource: `
        import { test } from 'pad:test'
        import './solution'
        ${DEFINE_GET_STUCK}
        test('finishes', () => {})
        test('never finishes', () => {
          getStuck()
        })
      `,
      requires: [],
      allowedImports: [],
      stack: 'ts',
    }
    const { events } = start('', twoTests, 300)

    await pollRun(() => events).toContainEqual({ type: 'stopped' })
    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan('finishes', 'never finishes'),
      passed('finishes'),
      { type: 'stopped' },
    ])
  })
})

describe('after "tests done"', () => {
  it('the sandbox stays alive: a log from a real timer still arrives', async () => {
    const { events } = start(
      `${oneTestSolution}\nsetTimeout(() => console.log('late'), 30)`,
      oneTestProblem,
    )

    await pollRun(() => events).toContainEqual(log('late'))
    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan(REMINDS),
      passed(REMINDS),
      { type: 'tests done' },
      log('late'),
    ])
  })
})
