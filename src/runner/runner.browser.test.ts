import { afterEach, describe, expect, it, vi } from 'vitest'
import pixelPath from './fixtures/pixel.svg?url'
import {
  createRunner,
  TEST_SANDBOX_OPACITY,
  type Frame,
  type RunEvent,
  type RunHandle,
} from './runner'
import {
  DEFINE_GET_STUCK,
  frameAt,
  LOADED,
  log,
  logged,
  NO_TESTS,
  NO_TESTS_RAN,
  oneFile,
  pollRun,
  sandboxes,
  STOPPED,
  TEST_START_LIMIT_MS,
  TESTS_DONE,
  trackRuns,
  wait,
} from './testHelpers'

const runner = createRunner()

// Every Run here is of the problem with no tests, unless a test says otherwise.
const { start, runToTestsDone, keep, discardRuns } = trackRuns(runner)

const loadError = (name: string, message: string, frames: Frame[] = []): RunEvent => ({
  type: 'load error',
  error: { name, message, frames },
})

/** Whether the page itself, outside any sandbox, can load an image. */
function imageLoads(url: string) {
  return new Promise<boolean>((resolve) => {
    const image = new Image()
    image.onload = () => resolve(true)
    image.onerror = () => resolve(false)
    image.src = url
  })
}

/**
 * Records what a Run's sandbox sends the page, so a test can replay it. It listens
 * on the page's end of every channel made while it records, which in these tests
 * is only the runner's.
 */
function recordSandboxMessages() {
  const payloads: unknown[] = []
  const RealMessageChannel = window.MessageChannel
  window.MessageChannel = class extends RealMessageChannel {
    constructor() {
      super()
      this.port1.addEventListener('message', (message) => payloads.push(message.data))
    }
  }
  return { payloads, stop: () => (window.MessageChannel = RealMessageChannel) }
}

/** Resolves once every message already posted to the page has been delivered. */
function pageMessagesDelivered() {
  return new Promise<void>((resolve) => {
    const marker = crypto.randomUUID()
    const onMessage = (message: MessageEvent) => {
      if (message.data !== marker) return
      window.removeEventListener('message', onMessage)
      resolve()
    }
    window.addEventListener('message', onMessage)
    window.postMessage(marker, '*')
  })
}

afterEach(() => {
  discardRuns()
  vi.useRealTimers()
})

describe('prepare', () => {
  it('reports ready once the compiler has loaded', async () => {
    await expect(runner.prepare()).resolves.toEqual({ status: 'ready' })
  })
})

describe('a Run', () => {
  it('emits "started", each console call, "loaded", then an empty "plan" and "tests done"', async () => {
    const events = await runToTestsDone(`console.log('hello')`)

    expect(events).toEqual([
      { type: 'started' },
      log('hello'),
      { type: 'loaded' },
      ...NO_TESTS_RAN,
    ])
  })

  it('reports each console level', async () => {
    const events = await runToTestsDone(`
      console.log('a log')
      console.info('some info')
      console.warn('a warning')
      console.error('an error')
      console.debug('a debug line')
    `)

    expect(events).toEqual([
      { type: 'started' },
      log('a log'),
      logged('info', 'some info'),
      logged('warn', 'a warning'),
      logged('error', 'an error'),
      logged('debug', 'a debug line'),
      { type: 'loaded' },
      ...NO_TESTS_RAN,
    ])
  })

  it('compiles TypeScript', async () => {
    const { events } = start(`
      const double = (n: number): number => n * 2
      console.log(double(21))
    `)

    await pollRun(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual(log('42'))
  })

  // The pure module's tests check the formatting against Node itself. These two texts are what
  // the local Node 24.15 printed for the same calls, copied here on Dec 23 2026: a browser test
  // can't ask Node. Node wraps an array of more than six items, which is what tells its
  // formatting from any other.
  it('prints the values of a console call as Node does', async () => {
    const { events } = start(`
      console.log('point', 3, { x: 1, y: [2, null] }, undefined)
      console.log([1, 2, 3, 4, 5, 6, 7])
    `)

    await pollRun(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual(log('point 3 { x: 1, y: [ 2, null ] } undefined'))
    expect(events).toContainEqual(log('[\n  1, 2, 3, 4,\n  5, 6, 7\n]'))
  })

  it('still reports a log from a real timer that fires after "loaded"', async () => {
    const { events } = start(`setTimeout(() => console.log('late'), 30)`)

    const late = log('late')
    await pollRun(() => events).toContainEqual(late)
    expect(events).toEqual([{ type: 'started' }, { type: 'loaded' }, ...NO_TESTS_RAN, late])
  })
})

describe('the console cap', () => {
  const OUTPUT_CAPPED: RunEvent = { type: 'output capped' }

  const consoleAndCap = (events: RunEvent[]) =>
    events.filter((event) => event.type === 'console' || event.type === 'output capped')

  /** `log(1)` to `log(count)`, as the events of a loop that logs its counter. */
  const countedLogs = (count: number) =>
    Array.from({ length: count }, (_, index) => log(String(index + 1)))

  it('sends 1,000 console calls, then "output capped" once, then nothing', async () => {
    const { events } = start(`
      for (let call = 1; call <= 1005; call++) console.log(call)
      console.error('another level')
      setTimeout(() => console.log('late'), 20)
    `)

    await pollRun(() => events).toContainEqual(TESTS_DONE)
    await wait(60)

    expect(consoleAndCap(events)).toEqual([...countedLogs(1_000), OUTPUT_CAPPED])
  })

  it('sends no "output capped" for a Run that makes exactly 1,000 calls', async () => {
    const events = await runToTestsDone(`
      for (let call = 1; call <= 1000; call++) console.log(call)
    `)

    expect(consoleAndCap(events)).toEqual(countedLogs(1_000))
  })

  it('is counted afresh by every Run', async () => {
    await runToTestsDone(`for (let call = 1; call <= 1005; call++) console.log(call)`)

    const events = await runToTestsDone(`console.log(1)`)

    expect(consoleAndCap(events)).toEqual(countedLogs(1))
  })
})

describe('console methods other than the five levels', () => {
  const consoleEvents = (events: RunEvent[]) => events.filter((event) => event.type === 'console')

  it('shows dir, table and trace as log entries of their arguments', async () => {
    const events = await runToTestsDone(`
      console.dir({ a: 1 })
      console.table(['row'])
      console.trace('how I got here', 2)
    `)

    // The three texts are what the local Node 24.15's `util.format` returned for the same
    // arguments, copied here on Dec 23 2026.
    expect(consoleEvents(events)).toEqual([
      log('{ a: 1 }'),
      log("[ 'row' ]"),
      log('how I got here 2'),
    ])
  })

  it('shows nothing for any other method, and the Run goes on', async () => {
    const events = await runToTestsDone(`
      console.group('a group')
      console.count('a counter')
      console.assert(false, 'an assertion')
      console.groupEnd()
      console.log('after them')
    `)

    expect(consoleEvents(events)).toEqual([log('after them')])
  })
})

describe('an Error in a console call', () => {
  it('is carried by the console event when it is the only argument', async () => {
    const code = `console.error(new TypeError('x is broken'))`
    const { events } = start(code)

    await pollRun(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual({
      type: 'console',
      level: 'error',
      text: 'TypeError: x is broken',
      testName: null,
      error: { name: 'TypeError', message: 'x is broken', frames: [frameAt(code, 'new TypeError')] },
    })
  })

  // The two texts are Node's form for an error with no stack frames (spec, "Console entry text").
  it('is not carried when it is inside an object or after a string, and no stack is shown', async () => {
    const { events } = start(`
      console.log({ err: new TypeError('x is broken') })
      console.log('failed', new TypeError('x is broken'))
    `)

    await pollRun(() => events).toContainEqual(LOADED)
    expect(events.filter((event) => event.type === 'console')).toEqual([
      log('{ err: [TypeError: x is broken] }'),
      log('failed [TypeError: x is broken]'),
    ])
  })

  // Ticket 14 reads an Error's stack to find its frames, so printing one must not cost it its stack.
  it('still has its own stack after it is printed', async () => {
    const { events } = start(`
      const error = new TypeError('x is broken')
      const stackBefore = error.stack
      console.log({ error })
      console.log(stackBefore.includes('\\n    at '), error.stack === stackBefore)
    `)

    await pollRun(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual(log('true true'))
  })
})

describe('a syntax error', () => {
  it('gives a "compile error" with file, line and column, and no sandbox', async () => {
    const { events } = start('const ok = 1\nconst broken = = 2\n')

    await pollRun(() => events).not.toHaveLength(0)
    await wait(40)

    // The text is esbuild's own, as esbuild-wasm 0.28.2 gives it for this code.
    expect(events).toEqual([
      {
        type: 'compile error',
        errors: [
          {
            file: 'solution.ts',
            position: { line: 2, column: 16 },
            text: 'Unexpected "="',
            missingExport: false,
          },
        ],
      },
    ])
    expect(sandboxes()).toHaveLength(0)
  })

  it('counts the column in characters, as an editor does, not in bytes', async () => {
    const { events } = start(`const ok = 1\nconst s = 'é→😀'; const broken = = 2\n`)

    await pollRun(() => events).not.toHaveLength(0)

    // The second "=" is the 34th character of its line (the emoji counts as two) and its 39th byte.
    expect(events).toEqual([
      {
        type: 'compile error',
        errors: [
          {
            file: 'solution.ts',
            position: { line: 2, column: 34 },
            text: 'Unexpected "="',
            missingExport: false,
          },
        ],
      },
    ])
  })
})

describe('a file that throws while loading', () => {
  it('gives a "load error" with the error\'s name and message, and no "loaded"', async () => {
    const code = `
      console.log('before the throw')
      throw new TypeError('x is broken')
    `
    const { events } = start(code)
    const expected = loadError('TypeError', 'x is broken', [frameAt(code, 'new TypeError')])

    await pollRun(() => events).toContainEqual(expected)
    await wait(40)

    expect(events).toEqual([{ type: 'started' }, log('before the throw'), expected])
  })

  it('reports a thrown value that is not an error by its text, with no name', async () => {
    const { events } = start(`throw 'only a string'`)

    await pollRun(() => events).toContainEqual(loadError('', 'only a string'))
  })

  it('still reports an error whose message is not a string', async () => {
    const code = `
      throw Object.assign(new Error('replaced'), { message: Object.create(null) })
    `
    const { events } = start(code)

    // The message is an object with no prototype. The text is the local Node 24.15's for one.
    await pollRun(() => events)
      .toContainEqual(
        loadError('Error', '[Object: null prototype] {}', [frameAt(code, 'new Error')]),
      )
  })
})

describe('the sandbox', () => {
  it('is one almost transparent iframe that allows scripts and forms and nothing else', async () => {
    const { events } = start(`console.log('running')`)
    await pollRun(() => events).toContainEqual(LOADED)

    expect(sandboxes()).toHaveLength(1)
    expect(sandboxes()[0].getAttribute('sandbox')).toBe('allow-scripts allow-forms')
    // Not 0: Chromium would never draw it, and would slow its animation frames (DECISIONS.md D25).
    expect(getComputedStyle(sandboxes()[0]).opacity).toBe(TEST_SANDBOX_OPACITY)
    expect(Number(TEST_SANDBOX_OPACITY)).toBeGreaterThan(0)
  })

  it('is fresh for every Run', async () => {
    const first = start(`Object.assign(globalThis, { leftover: 'from the first Run' })`)
    await pollRun(() => first.events).toContainEqual(LOADED)

    const second = start(`console.log(typeof (globalThis as { leftover?: string }).leftover)`)
    await pollRun(() => second.events).toContainEqual(LOADED)

    expect(second.events).toContainEqual(log('undefined'))
  })

  it('fetches nothing', async () => {
    const { events } = start(`console.log(performance.getEntriesByType('resource').length)`)
    await pollRun(() => events).toContainEqual(LOADED)

    expect(events).toContainEqual(log('0'))
  })

  // Expected values are the spike's findings (docs/runner-spike-notes.md, "What was checked").
  it("keeps user code away from the page's document and storage", async () => {
    const events = await runToTestsDone(`
      const attempts: Record<string, () => unknown> = {
        'parent.document': () => parent.document,
        'localStorage': () => localStorage,
        'document.cookie': () => document.cookie,
      }
      for (const [name, attempt] of Object.entries(attempts)) {
        try {
          attempt()
          console.log(name + ' was readable')
        } catch (error) {
          console.log(name + ' threw ' + (error as Error).name)
        }
      }
      console.log('origin is ' + self.origin)
    `)

    expect(events).toEqual([
      { type: 'started' },
      log('parent.document threw SecurityError'),
      log('localStorage threw SecurityError'),
      log('document.cookie threw SecurityError'),
      log('origin is null'),
      { type: 'loaded' },
      ...NO_TESTS_RAN,
    ])
  })
})

describe('the network policy', () => {
  const consoleEvents = (events: RunEvent[]) => events.filter((event) => event.type === 'console')

  it("is a meta tag in the sandbox's document, ahead of the runtime's script", async () => {
    const { events } = start('')
    await pollRun(() => events).toContainEqual(LOADED)

    const parsed = new DOMParser().parseFromString(sandboxes()[0].srcdoc, 'text/html')
    // In document order, so with no policy tag the script comes first and has no content.
    const [policy, runtime] = parsed.querySelectorAll(
      'meta[http-equiv="Content-Security-Policy"], script',
    )

    // The policy as the spec gives it ("Sandbox"), with D23's addition for forms.
    expect(policy.getAttribute('content')).toBe(
      "default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'; form-action 'none'",
    )
    expect(runtime.tagName).toBe('SCRIPT')
  })

  it('rejects a fetch from user code', async () => {
    // The test server's own address, so nothing leaves this machine. "no-cors" takes
    // cross-origin rules out of it. A fetch can still fail for other reasons, so the
    // user code waits for the browser to say which part of the policy refused it.
    const { events } = start(`
      const refusedBy = new Promise((resolve) => {
        document.addEventListener('securitypolicyviolation', (violation) => {
          resolve(violation.effectiveDirective)
        })
      })
      fetch(${JSON.stringify(location.origin)}, { mode: 'no-cors' }).then(
        () => console.log('fetch resolved'),
        async (error) => {
          console.log('fetch rejected with ' + error.name + ', refused by ' + (await refusedBy))
        },
      )
    `)

    // "connect-src" is the directive that covers fetch; the policy's "default-src" stands in for it.
    await pollRun(() => consoleEvents(events))
      .toEqual([log('fetch rejected with TypeError, refused by connect-src')])
  })

  it('never loads an image that user code asks for', async () => {
    const pixelURL = new URL(pixelPath, location.href).href
    // The page has no policy and loads the same file, so a failure in the sandbox
    // is a refusal and not a broken fixture.
    await expect(imageLoads(pixelURL)).resolves.toBe(true)

    const { events } = start(`
      const image = new Image()
      image.onload = () => console.log('image loaded')
      image.onerror = () => console.log('image failed')
      image.src = ${JSON.stringify(pixelURL)}
    `)

    await pollRun(() => consoleEvents(events)).toEqual([log('image failed')])
  })
})

describe('the cutoff', () => {
  it('removes the sandbox and emits "stopped"', async () => {
    // Long enough for the sandbox to load its document and the file first.
    const { events } = start(`console.log('running')`, NO_TESTS, 500)

    await pollRun(() => events).toContainEqual(STOPPED)

    expect(events).toEqual([{ type: 'started' }, log('running'), LOADED, ...NO_TESTS_RAN, STOPPED])
    expect(sandboxes()).toHaveLength(0)
  })

  it('is the last thing a Run emits', async () => {
    const { events } = start(`setInterval(() => console.log('tick'), 5)`, NO_TESTS, 500)
    await pollRun(() => events).toContainEqual(log('tick'))
    await pollRun(() => events).toContainEqual(STOPPED)

    const heard = events.length
    await wait(40)

    expect(events).toHaveLength(heard)
    expect(events.at(-1)).toEqual(STOPPED)
  })

  it('counts from "started", on the page\'s real clock', async () => {
    const heardAt: Partial<Record<RunEvent['type'], number>> = {}
    const handle = runner.run({ files: oneFile(''), ...NO_TESTS, cutoffMs: 150 }, (event) => {
      heardAt[event.type] = performance.now()
    })
    keep(handle)

    await pollRun(() => heardAt.stopped).toBeDefined()

    // A timer can fire a fraction of a millisecond early by the page's clock.
    expect(heardAt.stopped! - heardAt.started!).toBeGreaterThanOrEqual(149)
  })

  // A file can reach its Run's port while it loads (spec, "Known gaps"), so it can post "started".
  it('counts from the first "started" only: a file that posts another does not restart it', async () => {
    // The second "started" goes out halfway through the cutoff. Kept, it would stop the Run at
    // 1,500 ms or later; dropped, at 1,000 ms. The bound of 1,400 ms leaves 400 ms for a busy
    // machine and 100 ms for the two messages to be delivered at different speeds.
    const heard: { event: RunEvent; at: number }[] = []
    const postsStartedAgain = `
      const { runId } = window.event.data
      const [port] = window.event.ports
      setTimeout(() => {
        port.postMessage({ runId, event: { type: 'started' } })
        console.log('posted again')
      }, 500)
    `
    const input = {
      files: oneFile(postsStartedAgain),
      ...NO_TESTS,
      cutoffMs: 1_000,
      startLimitMs: TEST_START_LIMIT_MS,
    }
    keep(runner.run(input, (event) => heard.push({ event, at: performance.now() })))

    await pollRun(() => heard.map(({ event }) => event)).toContainEqual(STOPPED)
    // Long enough for a second "stopped" from a cutoff that had restarted.
    await wait(600)

    const at = (type: RunEvent['type']) => heard.filter(({ event }) => event.type === type).map(({ at }) => at)
    // The log follows the second "started" on the port, so this shows it arrived before the stop.
    expect(heard.map(({ event }) => event)).toContainEqual(log('posted again'))
    expect(at('started')).toHaveLength(1)
    expect(at('stopped')).toHaveLength(1)
    // A timer can fire a fraction of a millisecond early by the page's clock.
    expect(at('stopped')[0]! - at('started')[0]!).toBeGreaterThanOrEqual(999)
    expect(at('stopped')[0]! - at('started')[0]!).toBeLessThan(1_400)
  })

  it('comes 5,000 ms after "started" unless another is passed in', async () => {
    // Only the page's timers are faked; no test waits out the real 5 seconds.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const events: RunEvent[] = []
    // Not polled for: `expect.poll` moves faked timers forward each time it looks.
    await new Promise<void>((loaded) => {
      const handle = runner.run({ files: oneFile(`console.log('running')`), ...NO_TESTS }, (event) => {
        events.push(event)
        if (event.type === 'loaded') loaded()
      })
      keep(handle)
    })

    vi.advanceTimersByTime(4_999)
    expect(events).not.toContainEqual(STOPPED)

    vi.advanceTimersByTime(1)
    expect(events.at(-1)).toEqual(STOPPED)
  })
})

describe('a Run with no cutoff', () => {
  it('never emits "stopped": its sandbox lives until the Run is discarded', async () => {
    // Only the page's timers are faked, so the test can look an hour ahead at once.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const events: RunEvent[] = []
    // Not polled for: `expect.poll` moves faked timers forward each time it looks.
    const handle = await new Promise<RunHandle>((loaded) => {
      const input = { files: oneFile(`console.log('running')`), ...NO_TESTS, cutoffMs: null }
      const run = runner.run(input, (event) => {
        events.push(event)
        if (event.type === 'loaded') loaded(run)
      })
      keep(run)
    })

    vi.advanceTimersByTime(60 * 60 * 1_000)

    expect(events).not.toContainEqual(STOPPED)
    expect(sandboxes()).toHaveLength(1)
    handle.discard()
    expect(sandboxes()).toHaveLength(0)
  })

  it('leaves the page responsive while its file is stuck, and discarding it removes its sandbox', async () => {
    // Stuck for 1.5 s after it loads. The log after it shows it had got unstuck.
    const code = `${DEFINE_GET_STUCK}\ngetStuck()\nconsole.log('unstuck')`
    const { events, handle } = start(code, NO_TESTS, null)
    await pollRun(() => events).toContainEqual({ type: 'started' })

    // A frozen page would run none of these while the sandbox spins.
    let pageTicks = 0
    const ticking = setInterval(() => pageTicks++, 10)
    await wait(500)
    clearInterval(ticking)

    expect(pageTicks).toBeGreaterThan(10)
    // Still stuck as the page was checked, and as the Run is discarded.
    expect(events).not.toContainEqual(log('unstuck'))
    expect(events).toEqual([{ type: 'started' }])
    expect(sandboxes()).toHaveLength(1)
    handle.discard()
    expect(sandboxes()).toHaveLength(0)
  })
})

describe('a file stuck in an infinite loop', () => {
  const stuck = `${DEFINE_GET_STUCK}\ngetStuck()`

  it('is stopped at the cutoff with no "loaded", and the page stays responsive', async () => {
    const { events } = start(stuck, NO_TESTS, 300)
    await pollRun(() => events).toContainEqual({ type: 'started' })

    // A frozen page would run none of these while the sandbox spins.
    let pageTicks = 0
    const ticking = setInterval(() => pageTicks++, 10)
    await pollRun(() => events).toContainEqual(STOPPED)
    clearInterval(ticking)

    expect(events).toEqual([{ type: 'started' }, STOPPED])
    expect(pageTicks).toBeGreaterThan(10)
    expect(sandboxes()).toHaveLength(0)
  })

  it('does not hold up the next Run', async () => {
    // Endless, unlike the others: nothing here cuts it off, and it must still be stuck when
    // the second Run is done.
    const first = start(`console.log('about to get stuck'); while (true) {}`)
    await pollRun(() => first.events).toContainEqual(log('about to get stuck'))

    const second = start(`console.log('running again')`)
    await pollRun(() => second.events).toContainEqual(TESTS_DONE)

    expect(first.events).toEqual([{ type: 'started' }, log('about to get stuck')])
    expect(second.events).toEqual([
      { type: 'started' },
      log('running again'),
      LOADED,
      ...NO_TESTS_RAN,
    ])
    expect(sandboxes()).toHaveLength(1)
  })

  it('still reports a log made just before the loop', async () => {
    const { events } = start(`${DEFINE_GET_STUCK}\nconsole.log('before'); getStuck()`, NO_TESTS, 300)

    await pollRun(() => events).toContainEqual(STOPPED)

    expect(events).toEqual([{ type: 'started' }, log('before'), STOPPED])
  })
})

describe('a microtask that never ends', () => {
  const stuckMicrotask = `${DEFINE_GET_STUCK}\nPromise.resolve().then(getStuck)`

  // "plan" goes out with "loaded", before any microtask the file queued can run.
  it('does not take "loaded" with it', async () => {
    const { events } = start(stuckMicrotask, NO_TESTS, 300)

    await pollRun(() => events).toContainEqual(STOPPED)

    expect(events).toEqual([{ type: 'started' }, LOADED, { type: 'plan', tests: [] }, STOPPED])
  })

  it('does not take a "load error" with it', async () => {
    const code = `${stuckMicrotask}\nthrow new Error('x')`
    const { events } = start(code, NO_TESTS, 300)

    await pollRun(() => events).toContainEqual(STOPPED)

    expect(events).toEqual([
      { type: 'started' },
      loadError('Error', 'x', [frameAt(code, 'new Error')]),
      STOPPED,
    ])
  })
})

describe('discarding a Run', () => {
  const ticking = `setInterval(() => console.log('tick'), 5)`

  it('happens when the next Run starts: the earlier sandbox is removed and silenced', async () => {
    const first = start(ticking)
    await pollRun(() => first.events).toContainEqual(log('tick'))

    const second = start(`setTimeout(() => console.log('much later'), 40)`)
    const heardByFirst = first.events.length
    await pollRun(() => second.events).toContainEqual(log('much later'))

    expect(first.events).toHaveLength(heardByFirst)
    expect(sandboxes()).toHaveLength(1)
  })

  it('happens through its handle: the sandbox is removed and silenced', async () => {
    const { events, handle } = start(ticking)
    await pollRun(() => events).toContainEqual(log('tick'))

    handle.discard()
    const heard = events.length
    await wait(40)

    expect(events).toHaveLength(heard)
    expect(sandboxes()).toHaveLength(0)
  })

  it('silences events its sandbox had already posted', async () => {
    const events: RunEvent[] = []
    const handle = runner.run(
      { files: oneFile(`for (let i = 0; i < 50; i++) console.log('burst')`), ...NO_TESTS },
      (event) => {
        events.push(event)
        // Discard on the first log, while the other 49 are still on their way.
        if (event.type === 'console') handle.discard()
      },
    )
    keep(handle)
    await pollRun(() => events).toContainEqual(log('burst'))
    await wait(40)

    expect(events).toEqual([{ type: 'started' }, log('burst')])
  })

  it('from its own "started" event removes the sandbox it has just made', async () => {
    const events: RunEvent[] = []
    const handle = runner.run({ files: oneFile(`console.log('never heard')`), ...NO_TESTS }, (event) => {
      events.push(event)
      if (event.type === 'started') handle.discard()
    })
    keep(handle)
    await pollRun(() => events).toContainEqual({ type: 'started' })

    expect(sandboxes()).toHaveLength(0)
  })

  it('before it has compiled means it never starts', async () => {
    const first = start(`console.log('never')`)
    first.handle.discard()

    // The first Run asked for the compiler first, so it has compiled by the time this one loads.
    const second = start(`console.log('second')`)
    await pollRun(() => second.events).toContainEqual(LOADED)

    expect(first.events).toEqual([])
    expect(sandboxes()).toHaveLength(1)
  })
})

describe('messages to the page', () => {
  it("are ignored when posted to the page's window, even with the Run's identifier", async () => {
    const recording = recordSandboxMessages()
    const events = await runToTestsDone(`console.log('once')`)

    recording.stop()
    expect(recording.payloads).not.toHaveLength(0)

    // The same payloads, identifier included, but posted to the page's window by the page itself.
    for (const payload of recording.payloads) window.postMessage(payload, '*')
    await pageMessagesDelivered()

    expect(events).toEqual([{ type: 'started' }, log('once'), { type: 'loaded' }, ...NO_TESTS_RAN])
  })

  it("can't come from another Run's sandbox, even with that Run's identifier", async () => {
    const recording = recordSandboxMessages()
    const first = start(`console.log('from the first Run')`)
    await pollRun(() => first.events).toContainEqual(TESTS_DONE)
    recording.stop()
    expect(recording.payloads).not.toHaveLength(0)
    const heardByFirst = [...first.events]

    // The second Run's file replays the first Run's payloads to the page's window, and on its
    // own Run's port, which it can read from the request while it loads. The page hears those
    // on the port, so only the identifier they carry can tell it they are not this Run's.
    const second = start(`
      const payloads = ${JSON.stringify(recording.payloads)}
      const [port] = window.event.ports
      for (const payload of payloads) {
        parent.postMessage(payload, '*')
        port.postMessage(payload)
      }
      console.log('from the second Run')
    `)
    await pollRun(() => second.events).toContainEqual(TESTS_DONE)
    await pageMessagesDelivered()

    expect(first.events).toEqual(heardByFirst)
    expect(second.events).toEqual([
      { type: 'started' },
      log('from the second Run'),
      { type: 'loaded' },
      ...NO_TESTS_RAN,
    ])
  })

  it("still arrive when user code replaces the port's postMessage", async () => {
    const events = await runToTestsDone(`
      MessagePort.prototype.postMessage = () => {}
      console.log('still heard')
    `)

    expect(events).toEqual([
      { type: 'started' },
      log('still heard'),
      { type: 'loaded' },
      ...NO_TESTS_RAN,
    ])
  })
})
