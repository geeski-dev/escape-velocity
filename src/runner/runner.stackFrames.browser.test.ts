import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent, type RunProblem } from './runner'
import { SCRIPT_URL } from './sandbox/protocol'
import { frameAt, pollRun, trackRuns } from './testHelpers'

const { start, discardRuns } = trackRuns(createRunner())

afterEach(discardRuns)

/** Waits for the Run's first event of this type. */
async function first<T extends RunEvent['type']>(events: RunEvent[], type: T) {
  await pollRun(() => events.map((event) => event.type)).toContain(type)
  return events.find((event): event is Extract<RunEvent, { type: T }> => event.type === type)!
}

/** The raw stack names the compiled script in every frame of it, and none of it may reach a listener. */
const expectNoRawStack = (events: RunEvent[]) => {
  expect(JSON.stringify(events)).not.toContain(SCRIPT_URL)
  expect(JSON.stringify(events)).not.toContain('    at ')
}

/** One test, which calls the user's `remind`. Its own frame is in the hidden test. */
const callsRemind: RunProblem = {
  hiddenTestSource: `
    import { expect, test } from 'pad:test'
    import { remind } from './solution'

    test('reminds', () => {
      expect(remind(), 'did not remind').to.equal('reminded')
    })
  `,
  requires: [],
  allowedImports: [],
  stack: 'ts',
}

describe('stack frames', () => {
  it("of a load error are the lines in the user's file that threw", async () => {
    const code = `
      const ready = 1
      throw new TypeError('x is broken')
    `
    const { events } = start(code)

    expect(await first(events, 'load error')).toEqual({
      type: 'load error',
      error: { name: 'TypeError', message: 'x is broken', frames: [frameAt(code, 'new TypeError')] },
    })
    expectNoRawStack(events)
  })

  it("of an error thrown in a test are every line in the user's file, in stack order, and none in the hidden test", async () => {
    const code = `
      export function remind() {
        return check(1)
      }

      function check(times: number) {
        throw new RangeError('checked ' + times)
      }
    `
    const { events } = start(code, callsRemind)

    const result = await first(events, 'test')
    expect(result).toMatchObject({ result: 'failed', message: 'RangeError: checked 1' })
    expect(result).toHaveProperty('error.frames', [frameAt(code, 'new RangeError'), frameAt(code, 'check(1)')])
    expectNoRawStack(events)
  })

  it('of an error thrown in a timer callback are its line', async () => {
    const code = `
      setTimeout(() => {
        throw new TypeError('from a timer')
      }, 5)
    `
    const { events } = start(code)

    expect(await first(events, 'uncaught')).toEqual({
      type: 'uncaught',
      error: { name: 'TypeError', message: 'from a timer', frames: [frameAt(code, 'new TypeError')] },
    })
    expectNoRawStack(events)
  })

  it('of the error of a promise rejection that nothing handles are its line', async () => {
    const code = `
      const ready = 1
      void Promise.reject(new RangeError('from a promise'))
    `
    const { events } = start(code)

    expect(await first(events, 'uncaught')).toEqual({
      type: 'uncaught',
      error: { name: 'RangeError', message: 'from a promise', frames: [frameAt(code, 'new RangeError')] },
    })
    expectNoRawStack(events)
  })

  it('of an Error logged as the only argument are its line', async () => {
    const code = `
      const ready = 1
      console.error(new TypeError('logged'))
    `
    const { events } = start(code)

    expect(await first(events, 'console')).toEqual({
      type: 'console',
      level: 'error',
      text: 'TypeError: logged',
      testName: null,
      error: { name: 'TypeError', message: 'logged', frames: [frameAt(code, 'new TypeError')] },
    })
    expectNoRawStack(events)
  })

  it('count the column in characters, as an editor does, not in bytes', async () => {
    const code = `const s = 'é→😀'; throw new TypeError('after an emoji')`
    const { events } = start(code)

    // The emoji counts as two characters, and as four bytes.
    expect(await first(events, 'load error')).toHaveProperty('error.frames', [
      frameAt(code, 'new TypeError'),
    ])
  })

  it('are none for a failed assertion', async () => {
    const { events } = start(`export const remind = () => 'forgot'`, callsRemind)

    expect(await first(events, 'test')).toMatchObject({ message: 'did not remind', error: null })
  })
})
