import sandboxRuntimeSource from 'virtual:sandbox-runtime'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRunner, START_LIMIT_MS, type RunEvent, type RunHandle } from './runner'
import { buildSandboxDocument } from './sandbox/sandboxDocument'
import {
  DID_NOT_START,
  LOADED,
  log,
  NEVER_ALIVE_DOCUMENT,
  NO_TESTS,
  NO_TESTS_RAN,
  oneFile,
  pollRun,
  sandboxes,
  SHORT_START_LIMIT_MS,
  STOPPED,
  TEST_START_LIMIT_MS,
  wait,
} from './testHelpers'

// Runners whose sandbox is not the real one, supplied at the runner's seam. Their Runs are
// tracked here, not with `trackRuns`, whose warm-up Run needs a sandbox that works.
let handles: RunHandle[] = []

afterEach(() => {
  for (const handle of handles) handle.discard()
  handles = []
  vi.useRealTimers()
})

/** Resolves once the page has a sandbox's iframe, without a timer: tests here may fake them. */
function sandboxMade() {
  return new Promise<void>((resolve) => {
    if (sandboxes().length > 0) return resolve()
    const watch = new MutationObserver(() => {
      if (sandboxes().length === 0) return
      watch.disconnect()
      resolve()
    })
    watch.observe(document.body, { childList: true })
  })
}

describe('a sandbox that never comes alive', () => {
  const neverAlive = createRunner({ sandboxDocument: NEVER_ALIVE_DOCUMENT })

  /** A Run that never starts: its short start limit ends it, and its log is never heard. */
  const NEVER_STARTS = {
    files: oneFile(`console.log('never heard')`),
    ...NO_TESTS,
    startLimitMs: SHORT_START_LIMIT_MS,
  }

  it('ends its Run as "did not start" at the start limit, with nothing after it, and is removed', async () => {
    const events: RunEvent[] = []
    // A cutoff shorter than the start limit: it must not count while the sandbox is not alive.
    const input = { ...NEVER_STARTS, cutoffMs: 100 }
    handles.push(neverAlive.run(input, (event) => events.push(event)))

    await pollRun(() => events).toContainEqual(DID_NOT_START)
    await wait(200)

    expect(events).toEqual([DID_NOT_START])
    expect(sandboxes()).toHaveLength(0)
  })

  it('ends a Run with no cutoff the same way', async () => {
    const events: RunEvent[] = []
    handles.push(neverAlive.run({ ...NEVER_STARTS, cutoffMs: null }, (event) => events.push(event)))

    await pollRun(() => events).toContainEqual(DID_NOT_START)

    expect(events).toEqual([DID_NOT_START])
    expect(sandboxes()).toHaveLength(0)
  })

  it('waits 10,000 ms for it unless another start limit is passed in', async () => {
    // Only the page's timers are faked; no test waits out the real 10 seconds.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const events: RunEvent[] = []
    handles.push(neverAlive.run({ files: oneFile(''), ...NO_TESTS }, (event) => events.push(event)))
    // The runner sets the start limit in the step that makes the iframe.
    await sandboxMade()

    vi.advanceTimersByTime(9_999)
    expect(events).toEqual([])

    vi.advanceTimersByTime(1)
    expect(events).toEqual([DID_NOT_START])
  })

  it('is ended by discarding its Run while it waits: nothing is heard, and it is removed', async () => {
    const events: RunEvent[] = []
    const handle = neverAlive.run(NEVER_STARTS, (event) => events.push(event))
    handles.push(handle)
    await pollRun(() => sandboxes()).toHaveLength(1)

    handle.discard()
    await wait(500)

    expect(events).toEqual([])
    expect(sandboxes()).toHaveLength(0)
  })

  it('is ended by the next Run while it waits: the first Run hears nothing', async () => {
    const first: RunEvent[] = []
    handles.push(neverAlive.run(NEVER_STARTS, (event) => first.push(event)))
    await pollRun(() => sandboxes()).toHaveLength(1)

    const second: RunEvent[] = []
    handles.push(neverAlive.run(NEVER_STARTS, (event) => second.push(event)))
    await pollRun(() => second).toContainEqual(DID_NOT_START)

    expect(first).toEqual([])
    expect(sandboxes()).toHaveLength(0)
  })
})

/**
 * The real sandbox, but it takes the page's request only `ms` after it arrives, as a
 * sandbox that is slow to start would. It wraps the runtime's own listener for it.
 */
function aliveAfter(ms: number) {
  const holdRequests = `{
    const add = window.addEventListener.bind(window)
    window.addEventListener = (type, listener, options) =>
      add(type, type === 'message' ? (event) => setTimeout(() => listener(event), ${ms}) : listener, options)
  }`
  return buildSandboxDocument(`${holdRequests}\n${sandboxRuntimeSource}`)
}

describe('a sandbox that comes alive late', () => {
  const late = createRunner({ sandboxDocument: aliveAfter(600) })

  it('still gets its whole cutoff, counted from "started"', async () => {
    const events: RunEvent[] = []
    const heardAt: Partial<Record<RunEvent['type'], number>> = {}
    const input = {
      files: oneFile(`console.log('running')`),
      ...NO_TESTS,
      cutoffMs: 300,
      startLimitMs: TEST_START_LIMIT_MS,
    }
    handles.push(
      late.run(input, (event) => {
        events.push(event)
        heardAt[event.type] ??= performance.now()
      }),
    )

    await pollRun(() => events).toContainEqual(STOPPED)

    expect(events).toEqual([{ type: 'started' }, log('running'), LOADED, ...NO_TESTS_RAN, STOPPED])
    // A timer can fire a fraction of a millisecond early by the page's clock.
    expect(heardAt.stopped! - heardAt.started!).toBeGreaterThanOrEqual(299)
  })

  it('is not heard once the start limit has ended its Run', async () => {
    const events: RunEvent[] = []
    // The start limit is half the 600 ms the sandbox takes to come alive.
    const input = { files: oneFile(`console.log('too late')`), ...NO_TESTS, startLimitMs: SHORT_START_LIMIT_MS }
    handles.push(late.run(input, (event) => events.push(event)))

    await pollRun(() => events).toContainEqual(DID_NOT_START)
    // Long enough for the sandbox to have come alive, had it been left on the page.
    await wait(600)

    expect(events).toEqual([DID_NOT_START])
    expect(sandboxes()).toHaveLength(0)
  })
})

describe('a sandbox that has said it is alive', () => {
  const runner = createRunner()

  it('is no longer under the start limit: its Run ends once, at the cutoff', async () => {
    // Only the page's timers are faked. The sandbox starts in its own time, and the page's
    // clock stands still until the test moves it.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const events: RunEvent[] = []
    let hearStarted = () => {}
    const started = new Promise<void>((resolve) => (hearStarted = resolve))
    handles.push(
      runner.run({ files: oneFile(''), ...NO_TESTS }, (event) => {
        events.push(event)
        if (event.type === 'started') hearStarted()
      }),
    )
    await started

    // Past the cutoff, and as far as the start limit set when the sandbox was made.
    vi.advanceTimersByTime(START_LIMIT_MS)

    const ends = events.filter(({ type }) => type === 'stopped' || type === 'did not start')
    expect(ends).toEqual([STOPPED])
  })
})
