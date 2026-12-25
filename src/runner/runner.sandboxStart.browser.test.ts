import sandboxRuntimeSource from 'virtual:sandbox-runtime'
import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRunner, type RunEvent, type RunHandle } from './runner'
import { sandboxDocument } from './sandbox/sandboxDocument'
import {
  DID_NOT_START,
  log,
  NEVER_ALIVE_DOCUMENT,
  NO_TESTS,
  pollRun,
  TEST_START_LIMIT_MS,
  wait,
} from './testHelpers'

const LOADED: RunEvent = { type: 'loaded' }
const STOPPED: RunEvent = { type: 'stopped' }

/** What follows "loaded" when the problem has no tests. */
const NO_TESTS_RAN: RunEvent[] = [{ type: 'plan', tests: [] }, { type: 'tests done' }]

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

const sandboxes = () => document.querySelectorAll('iframe')

describe('a sandbox that never comes alive', () => {
  const neverAlive = createRunner({ sandboxDocument: NEVER_ALIVE_DOCUMENT })

  it('ends its Run as "did not start" at the start limit, with nothing after it, and is removed', async () => {
    const events: RunEvent[] = []
    // A cutoff shorter than the start limit: it must not count while the sandbox is not alive.
    const input = { code: `console.log('never heard')`, ...NO_TESTS, cutoffMs: 100, startLimitMs: 300 }
    handles.push(neverAlive.run(input, (event) => events.push(event)))

    await pollRun(() => events).toContainEqual(DID_NOT_START)
    await wait(200)

    expect(events).toEqual([DID_NOT_START])
    expect(sandboxes()).toHaveLength(0)
  })

  const NEVER = { code: `console.log('never heard')`, ...NO_TESTS, startLimitMs: 300 }

  it('waits 10,000 ms for it unless another start limit is passed in', async () => {
    // Only the page's timers are faked; no test waits out the real 10 seconds.
    vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] })
    const events: RunEvent[] = []
    handles.push(neverAlive.run({ code: '', ...NO_TESTS }, (event) => events.push(event)))
    // The runner sets the start limit in the step that makes the iframe.
    await sandboxMade()

    vi.advanceTimersByTime(9_999)
    expect(events).toEqual([])

    vi.advanceTimersByTime(1)
    expect(events).toEqual([DID_NOT_START])
  })

  it('is ended by discarding its Run while it waits: nothing is heard, and it is removed', async () => {
    const events: RunEvent[] = []
    const handle = neverAlive.run(NEVER, (event) => events.push(event))
    handles.push(handle)
    await pollRun(() => sandboxes()).toHaveLength(1)

    handle.discard()
    await wait(500)

    expect(events).toEqual([])
    expect(sandboxes()).toHaveLength(0)
  })

  it('is ended by the next Run while it waits: the first Run hears nothing', async () => {
    const first: RunEvent[] = []
    handles.push(neverAlive.run(NEVER, (event) => first.push(event)))
    await pollRun(() => sandboxes()).toHaveLength(1)

    const second: RunEvent[] = []
    handles.push(neverAlive.run(NEVER, (event) => second.push(event)))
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
  return sandboxDocument(`${holdRequests}\n${sandboxRuntimeSource}`)
}

describe('a sandbox that comes alive late', () => {
  const late = createRunner({ sandboxDocument: aliveAfter(600) })

  it('still gets its whole cutoff, counted from "started"', async () => {
    const events: RunEvent[] = []
    const heardAt: Partial<Record<RunEvent['type'], number>> = {}
    const input = {
      code: `console.log('running')`,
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
})
