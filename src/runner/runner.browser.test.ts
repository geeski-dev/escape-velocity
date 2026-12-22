import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent, type RunHandle } from './runner'

const runner = createRunner()

let handles: RunHandle[] = []

/** Starts a Run and collects what it emits. */
function start(code: string) {
  const events: RunEvent[] = []
  const handle = runner.run({ code }, (event) => events.push(event))
  handles.push(handle)
  return { events, handle }
}

const LOADED: RunEvent = { type: 'loaded' }

const log = (text: string): RunEvent => ({ type: 'console', level: 'log', text })

const sandboxes = () => document.querySelectorAll('iframe')

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms))

/** Records what the Run's sandbox posts to the page, so a test can replay it. */
function recordSandboxMessages() {
  const payloads: unknown[] = []
  const record = (message: MessageEvent) => {
    if (message.source === sandboxes()[0]?.contentWindow) payloads.push(message.data)
  }
  window.addEventListener('message', record)
  return { payloads, stop: () => window.removeEventListener('message', record) }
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
  for (const handle of handles) handle.discard()
  handles = []
})

describe('prepare', () => {
  it('reports ready once the compiler has loaded', async () => {
    await expect(runner.prepare()).resolves.toEqual({ status: 'ready' })
  })
})

describe('a Run', () => {
  it('emits "started", then each console call, then "loaded"', async () => {
    const { events } = start(`console.log('hello')`)

    await expect.poll(() => events).toContainEqual(LOADED)
    expect(events).toEqual([
      { type: 'started' },
      { type: 'console', level: 'log', text: 'hello' },
      { type: 'loaded' },
    ])
  })

  it('reports each console level', async () => {
    const { events } = start(`
      console.log('a log')
      console.info('some info')
      console.warn('a warning')
      console.error('an error')
      console.debug('a debug line')
    `)

    await expect.poll(() => events).toContainEqual(LOADED)
    expect(events).toEqual([
      { type: 'started' },
      { type: 'console', level: 'log', text: 'a log' },
      { type: 'console', level: 'info', text: 'some info' },
      { type: 'console', level: 'warn', text: 'a warning' },
      { type: 'console', level: 'error', text: 'an error' },
      { type: 'console', level: 'debug', text: 'a debug line' },
      { type: 'loaded' },
    ])
  })

  it('compiles TypeScript', async () => {
    const { events } = start(`
      const double = (n: number): number => n * 2
      console.log(double(21))
    `)

    await expect.poll(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual({ type: 'console', level: 'log', text: '42' })
  })

  it('prints the values of one console call on one line, in the temporary formatting', async () => {
    const { events } = start(`console.log('point', 3, { x: 1, y: [2, null] }, undefined)`)

    await expect.poll(() => events).toContainEqual(LOADED)
    expect(events).toContainEqual({
      type: 'console',
      level: 'log',
      text: 'point 3 {"x":1,"y":[2,null]} undefined',
    })
  })

  it('still reports a log from a real timer that fires after "loaded"', async () => {
    const { events } = start(`setTimeout(() => console.log('late'), 30)`)

    const late: RunEvent = { type: 'console', level: 'log', text: 'late' }
    await expect.poll(() => events).toContainEqual(late)
    expect(events).toEqual([{ type: 'started' }, { type: 'loaded' }, late])
  })
})

describe('the sandbox', () => {
  it('is one invisible iframe that allows scripts and nothing else', async () => {
    const { events } = start(`console.log('running')`)
    await expect.poll(() => events).toContainEqual(LOADED)

    expect(sandboxes()).toHaveLength(1)
    expect(sandboxes()[0].getAttribute('sandbox')).toBe('allow-scripts')
    expect(sandboxes()[0].checkVisibility()).toBe(false)
  })

  it('is fresh for every Run', async () => {
    const first = start(`Object.assign(globalThis, { leftover: 'from the first Run' })`)
    await expect.poll(() => first.events).toContainEqual(LOADED)

    const second = start(`console.log(typeof (globalThis as { leftover?: string }).leftover)`)
    await expect.poll(() => second.events).toContainEqual(LOADED)

    expect(second.events).toContainEqual(log('undefined'))
  })

  it('fetches nothing', async () => {
    const { events } = start(`console.log(performance.getEntriesByType('resource').length)`)
    await expect.poll(() => events).toContainEqual(LOADED)

    expect(events).toContainEqual(log('0'))
  })

  // Expected values are the spike's findings (docs/runner-spike-notes.md, "What was checked").
  it("keeps user code away from the page's document and storage", async () => {
    const { events } = start(`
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
    await expect.poll(() => events).toContainEqual(LOADED)

    expect(events).toEqual([
      { type: 'started' },
      log('parent.document threw SecurityError'),
      log('localStorage threw SecurityError'),
      log('document.cookie threw SecurityError'),
      log('origin is null'),
      { type: 'loaded' },
    ])
  })
})

describe('discarding a Run', () => {
  const ticking = `setInterval(() => console.log('tick'), 5)`

  it('happens when the next Run starts: the earlier sandbox is removed and silenced', async () => {
    const first = start(ticking)
    await expect.poll(() => first.events).toContainEqual(log('tick'))

    const second = start(`setTimeout(() => console.log('much later'), 40)`)
    const heardByFirst = first.events.length
    await expect.poll(() => second.events).toContainEqual(log('much later'))

    expect(first.events).toHaveLength(heardByFirst)
    expect(sandboxes()).toHaveLength(1)
  })

  it('happens through its handle: the sandbox is removed and silenced', async () => {
    const { events, handle } = start(ticking)
    await expect.poll(() => events).toContainEqual(log('tick'))

    handle.discard()
    const heard = events.length
    await wait(40)

    expect(events).toHaveLength(heard)
    expect(sandboxes()).toHaveLength(0)
  })

  it('silences events its sandbox had already posted', async () => {
    const events: RunEvent[] = []
    const handle = runner.run(
      { code: `for (let i = 0; i < 50; i++) console.log('burst')` },
      (event) => {
        events.push(event)
        // Discard on the first log, while the other 49 are still on their way.
        if (event.type === 'console') handle.discard()
      },
    )
    handles.push(handle)
    await expect.poll(() => events).toContainEqual(log('burst'))
    await wait(40)

    expect(events).toEqual([{ type: 'started' }, log('burst')])
  })

  it('from its own "started" event removes the sandbox it has just made', async () => {
    const events: RunEvent[] = []
    const handle = runner.run({ code: `console.log('never heard')` }, (event) => {
      events.push(event)
      if (event.type === 'started') handle.discard()
    })
    handles.push(handle)
    await expect.poll(() => events).toContainEqual({ type: 'started' })

    expect(sandboxes()).toHaveLength(0)
  })

  it('before it has compiled means it never starts', async () => {
    const first = start(`console.log('never')`)
    first.handle.discard()

    // The first Run asked for the compiler first, so it has compiled by the time this one loads.
    const second = start(`console.log('second')`)
    await expect.poll(() => second.events).toContainEqual(LOADED)

    expect(first.events).toEqual([])
    expect(sandboxes()).toHaveLength(1)
  })
})

describe('messages to the page', () => {
  it("are ignored unless they come from the Run's sandbox, even with its identifier", async () => {
    const recording = recordSandboxMessages()
    const { events } = start(`console.log('once')`)
    await expect.poll(() => events).toContainEqual(LOADED)
    recording.stop()
    expect(recording.payloads).not.toHaveLength(0)

    // The same payloads, identifier included, but posted by the page itself.
    for (const payload of recording.payloads) window.postMessage(payload, '*')
    await pageMessagesDelivered()

    expect(events).toEqual([{ type: 'started' }, log('once'), { type: 'loaded' }])
  })

  it("are ignored unless they carry the Run's identifier, even from its sandbox", async () => {
    const recording = recordSandboxMessages()
    const first = start(`console.log('from the first Run')`)
    await expect.poll(() => first.events).toContainEqual(LOADED)
    recording.stop()
    expect(recording.payloads).not.toHaveLength(0)

    // The second Run's own sandbox replays the first Run's payloads, then logs.
    const second = start(`
      for (const payload of ${JSON.stringify(recording.payloads)}) parent.postMessage(payload, '*')
      console.log('from the second Run')
    `)
    await expect.poll(() => second.events).toContainEqual(LOADED)

    expect(second.events).toEqual([
      { type: 'started' },
      log('from the second Run'),
      { type: 'loaded' },
    ])
  })
})
