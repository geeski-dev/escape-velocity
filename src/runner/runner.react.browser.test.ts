/** What a `react-ts` problem's files and hidden test get that a `ts` problem's don't. */
import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type FileTexts, type RunProblem } from './runner'
import {
  consoleTexts,
  frameAt,
  log,
  pollRun,
  results,
  sandboxes,
  TESTS_DONE,
  trackRuns,
  wait,
} from './testHelpers'

const { start, runToTestsDone, compileErrors, discardRuns } = trackRuns(createRunner())

afterEach(discardRuns)

/** MADE UP FOR TESTS. A `react-ts` problem whose hidden test is `tests`, with the test API imported. */
const reactProblem = (tests: string, changes: Partial<RunProblem> = {}): RunProblem => ({
  hiddenTestSource: `
    import { act, clock, expect, render, screen, test, user, within } from 'pad:test'
    ${tests}
  `,
  requires: [],
  allowedImports: ['react'],
  stack: 'react-ts',
  ...changes,
})

describe('a React component in the test sandbox', () => {
  it('is rendered with its props, from `.tsx` files that import each other, and found by its role', async () => {
    const files: FileTexts = {
      'App.tsx': `
        import { Sign } from './Sign'

        export function App({ name }: { name: string }) {
          return <main><Sign text={'Hello, ' + name} /></main>
        }
      `,
      'Sign.tsx': `
        export const Sign = ({ text }: { text: string }) => <h1>{text}</h1>
      `,
    }
    const problem = reactProblem(`
      import { App } from './App'

      test('greets', () => {
        render(<App name="Ada" />)
        const heading = within(screen.getByRole('main')).getByRole('heading')
        expect(heading.textContent).to.equal('Hello, Ada')
      })
    `)

    const events = await runToTestsDone(files, problem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      { type: 'plan', tests: ['greets'] },
      { type: 'test', name: 'greets', result: 'passed' },
      { type: 'tests done' },
    ])
  })
})

describe('render()', () => {
  it('renders in StrictMode, on the first render and on a later one', async () => {
    const app = `
      import { useEffect } from 'react'

      export function App({ name }: { name: string }) {
        useEffect(() => {
          console.log('mounted ' + name)
          return () => console.log('unmounted ' + name)
        }, [name])
        return null
      }
    `
    const problem = reactProblem(`
      import { App } from './App'

      test('mounts', () => {
        const { rerender } = render(<App key="1" name="first" />)
        console.log('rendered')
        rerender(<App key="2" name="second" />)
      })
    `)

    const events = await runToTestsDone({ 'App.tsx': app }, problem)

    // StrictMode alone mounts a component, unmounts it and mounts it again.
    expect(consoleTexts(events)).toEqual([
      'mounted first',
      'unmounted first',
      'mounted first',
      'rendered',
      'unmounted first',
      'mounted second',
      'unmounted second',
      'mounted second',
    ])
  })
})

describe("a `react-ts` problem's packages", () => {
  const importsDOM = `
    import React, { useState } from 'react'
    import { createPortal } from 'react-dom'

    export function App() {
      const [text] = useState('through a portal')
      return createPortal(<React.Fragment>{text}</React.Fragment>, document.body)
    }
  `
  const rendersApp = `
    import { App } from './App'

    test('renders', () => {
      render(<App />)
      expect(document.body.textContent).to.equal('through a portal')
    })
  `

  it('are the ones it allows: `react` and `react-dom` are the same React as the tests\'', async () => {
    const problem = reactProblem(rendersApp, { allowedImports: ['react', 'react-dom'] })

    const events = await runToTestsDone({ 'App.tsx': importsDOM }, problem)

    expect(results(events)).toEqual([['renders', 'passed']])
  })

  it('do not include `react-dom` when it is not allowed', async () => {
    const errors = await compileErrors({ 'App.tsx': importsDOM }, reactProblem(rendersApp))

    expect(errors).toEqual([
      expect.objectContaining({
        file: 'App.tsx',
        text: 'This problem does not provide the package react-dom.',
      }),
    ])
  })
})

describe('a missing export in a file that imports `react`', () => {
  it('is reported as that, though the hidden test holds JSX', async () => {
    const files: FileTexts = {
      'App.tsx': `
        import { useState } from 'react'

        export function Application() {
          return <p>{useState(1)[0]}</p>
        }
      `,
    }
    const problem = reactProblem(`
      import { App } from './App'

      test('renders', () => {
        render(<App />)
      })
    `)

    const errors = await compileErrors(files, problem)

    expect(errors).toEqual([
      { file: 'App.tsx', position: null, text: 'No export named App.', missingExport: true },
    ])
  })

  it('is reported before a package that is allowed and that nothing provides', async () => {
    const files: FileTexts = { 'App.tsx': `import 'left-pad'\n` }
    const problem = reactProblem(`
      import { App } from './App'

      test('renders', () => {
        render(<App />)
      })
    `, { allowedImports: ['react', 'left-pad'] })

    const errors = await compileErrors(files, problem)

    expect(errors.map(({ text }) => text)).toEqual(['No export named App.'])
  })
})

describe('user', () => {
  /** Two labelled text boxes. It logs each key it hears, and whether Shift was held. */
  const twoBoxes = `
    export function App() {
      return (
        <main onKeyDown={({ key, shiftKey }) => console.log(key + (shiftKey ? ' with Shift' : ''))}>
          <label>First <input /></label>
          <label>Second <input /></label>
        </main>
      )
    }
  `

  it('types and moves the focus with Tab, as a person would', async () => {
    const problem = reactProblem(`
      import { App } from './App'

      test('fills both', async () => {
        render(<App />)
        await user.click(screen.getByLabelText('First'))
        await user.keyboard('ab{Tab}c')
        const values = screen.getAllByRole('textbox').map((box) => (box as HTMLInputElement).value)
        expect(values).to.deep.equal(['ab', 'c'])
        expect(document.activeElement === screen.getByLabelText('Second')).to.equal(true)
      })
    `)

    const events = await runToTestsDone({ 'App.tsx': twoBoxes }, problem)

    expect(results(events)).toEqual([['fills both', 'passed']])
  })

  it('is set up again for each test, so a key one test holds is not held in the next', async () => {
    const problem = reactProblem(`
      import { App } from './App'

      test('holds Shift', async () => {
        render(<App />)
        await user.click(screen.getByLabelText('First'))
        await user.keyboard('{Shift>}')
      })

      test('does not', async () => {
        render(<App />)
        await user.click(screen.getByLabelText('First'))
        await user.keyboard('b')
      })
    `)

    const events = await runToTestsDone({ 'App.tsx': twoBoxes }, problem)

    expect(consoleTexts(events)).toEqual(['Shift with Shift', 'b'])
  })

  it('is gone once its test is over', async () => {
    const problem = reactProblem(`
      test('leaves a timer', () => {
        setTimeout(() => {
          try {
            void user.click(document.body)
            console.log('there was a user')
          } catch (error) {
            console.log((error as Error).message)
          }
        }, 100)
      })
    `)
    // A Debug Run, whose sandbox outlives its tests.
    const { events } = start('', problem, null)

    await pollRun(() => consoleTexts(events)).toEqual([
      'There is no user here. It is there only while a test runs.',
    ])
  })

  it('says so when it is used outside a test', async () => {
    const problem = reactProblem(`void user.click(document.body)`)
    const { events } = start('', problem)

    await pollRun(() => events).toContainEqual({
      type: 'load error',
      error: expect.objectContaining({
        message: 'There is no user here. It is there only while a test runs.',
      }),
    })
  })
})

describe('the page between tests', () => {
  it("no longer holds the last test's component, which was unmounted before the next test", async () => {
    const app = `
      import { useEffect } from 'react'

      export function App() {
        useEffect(() => () => console.log('unmounted'), [])
        return <p>shown</p>
      }
    `
    const problem = reactProblem(`
      import { App } from './App'

      test('first', () => {
        render(<App />)
        console.log('first is over')
      })

      test('second', () => {
        console.log('second begins')
        expect(document.body.childNodes.length).to.equal(0)
      })
    `)

    const events = await runToTestsDone({ 'App.tsx': app }, problem)

    expect(results(events)).toEqual([
      ['first', 'passed'],
      ['second', 'passed'],
    ])
    // The first is StrictMode's own.
    expect(consoleTexts(events)).toEqual([
      'unmounted',
      'first is over',
      'unmounted',
      'second begins',
    ])
  })
})

describe('a component that throws as it is unmounted', () => {
  it('fails the next test only, and the Run goes on', async () => {
    const app = `
      import { useEffect } from 'react'

      export const door = { stuck: false }

      export function App() {
        useEffect(() => () => {
          if (door.stuck) throw new RangeError('stuck')
        }, [])
        return null
      }
    `
    const problem = reactProblem(`
      import { App, door } from './App'

      test('leaves it stuck', () => {
        render(<App />)
        door.stuck = true
      })

      test('comes next', () => {})

      test('comes after that', () => {})
    `)

    const events = await runToTestsDone({ 'App.tsx': app }, problem)

    expect(results(events)).toEqual([
      ['leaves it stuck', 'passed'],
      ['comes next', 'RangeError: stuck'],
      ['comes after that', 'passed'],
    ])
  })
})

describe('a problem that requires the clock', () => {
  const requiresClock = { requires: ['clock' as const] }

  /** On a click it counts one second later, and says "Clicked" as soon as the clock moves at all. */
  const counter = `
    import { useState } from 'react'

    export function App() {
      const [count, setCount] = useState(0)
      const [clicked, setClicked] = useState(false)
      const onClick = () => {
        setTimeout(() => setClicked(true), 0)
        setTimeout(() => setCount((n) => n + 1), 1_000)
      }
      return (
        <button onClick={onClick}>
          {clicked ? 'Clicked' : 'Waiting'} {count}
        </button>
      )
    }
  `

  it('has a user that moves the clock on and never hangs, and queries that wait on it', async () => {
    const problem = reactProblem(`
      import { App } from './App'

      test('clicks', async () => {
        render(<App />)
        await user.click(screen.getByRole('button'))
        expect(screen.getByRole('button').textContent).to.equal('Clicked 0')
        await screen.findByRole('button', { name: 'Clicked 1' }, { timeout: 2_000 })
      })
    `, requiresClock)

    const events = await runToTestsDone({ 'App.tsx': counter }, problem)

    expect(results(events)).toEqual([['clicks', 'passed']])
    expect(consoleTexts(events)).toEqual([])
  })

  it('shows what a tick changed at once, with no warning from React, whichever method runs the timers', async () => {
    const problem = reactProblem(`
      import { App } from './App'

      const moves = {
        tick: () => clock.tick(1_000),
        tickAsync: () => clock.tickAsync(1_000),
        jump: () => clock.jump(1_000),
        next: () => clock.next(),
        nextAsync: () => clock.nextAsync(),
        runAll: () => clock.runAll(),
        runAllAsync: () => clock.runAllAsync(),
        runToLast: () => clock.runToLast(),
        runToLastAsync: () => clock.runToLastAsync(),
      }
      for (const [name, move] of Object.entries(moves)) {
        test(name, async () => {
          render(<App />)
          await user.click(screen.getByRole('button'))
          const before = clock.now
          const returned = move()
          const now = returned instanceof Promise ? await returned : returned
          expect(screen.getByRole('button').textContent).to.equal('Clicked 1')
          expect([now, clock.now - before]).to.deep.equal([clock.now, 1_000])
        })
      }
    `, requiresClock)

    const events = await runToTestsDone({ 'App.tsx': counter }, problem)

    const names = ['tick', 'tickAsync', 'jump', 'next', 'nextAsync', 'runAll', 'runAllAsync', 'runToLast', 'runToLastAsync']
    expect(results(events)).toEqual(names.map((name) => [name, 'passed']))
    expect(consoleTexts(events)).toEqual([])
  })
})

describe('a move to the next frame, or through the microtasks alone', () => {
  it('shows what it changed at once too, with no warning from React', async () => {
    const app = `
      import { useState } from 'react'

      export let show = (text: string) => {}

      export function App() {
        const [text, setText] = useState('')
        show = setText
        return text
      }
    `
    const problem = reactProblem(`
      import { App, show } from './App'

      test('moves', () => {
        render(<App />)
        queueMicrotask(() => show('a microtask'))
        clock.runMicrotasks()
        expect(document.body.textContent).to.equal('a microtask')
        requestAnimationFrame(() => show('a frame'))
        clock.runToFrame()
        expect(document.body.textContent).to.equal('a frame')
      })
    `, { requires: ['clock'] })

    const events = await runToTestsDone({ 'App.tsx': app }, problem)

    expect(results(events)).toEqual([['moves', 'passed']])
    expect(consoleTexts(events)).toEqual([])
  })
})

describe("React's warning about an update outside `act`", () => {
  it('is on while the tests run, and off once they are done', async () => {
    const app = `
      import { useState } from 'react'

      export let update = (text: string) => {}

      export function App() {
        const [text, setText] = useState('')
        update = setText
        return text
      }
    `
    const problem = reactProblem(`
      import { App, update } from './App'

      test('updates', () => {
        render(<App />)
        update('in the test')
        setTimeout(() => {
          update('after the tests')
          console.log('late')
        }, 100)
      })
    `)
    // A Debug Run, whose sandbox outlives its tests.
    const { events } = start({ 'App.tsx': app }, problem, null)
    await pollRun(() => events).toContainEqual(log('late'))

    const warning = expect.stringContaining('not wrapped in act')
    expect(consoleTexts(events)).toEqual([warning, 'late'])
  })
})

describe('a component that throws as it renders', () => {
  it("fails its test with a frame in the user's file, and is reported nowhere else", async () => {
    const app = `
      export function App() {
        throw new RangeError('no such thing')
      }
    `
    const problem = reactProblem(`
      import { App } from './App'

      test('renders', () => {
        render(<App />)
      })

      test('runs after it', () => {})
    `)

    const events = await runToTestsDone({ 'App.tsx': app }, problem)

    expect(events.slice(3)).toEqual([
      {
        type: 'test',
        name: 'renders',
        result: 'failed',
        message: 'RangeError: no such thing',
        detail: null,
        error: {
          name: 'RangeError',
          message: 'no such thing',
          frames: [frameAt(app, 'new RangeError', 'App.tsx')],
        },
      },
      { type: 'test', name: 'runs after it', result: 'passed' },
      { type: 'tests done' },
    ])
  })
})

describe('the end of the tests', () => {
  /** Its one test leaves timers that log, and throw, after it is over. */
  const leavesTimers = reactProblem(`
    test('leaves timers', () => {
      setTimeout(() => console.log('late'), 50)
      setTimeout(() => { throw new RangeError('later') }, 60)
    })
  `)

  it('removes the sandbox in an ordinary Run: no late output comes, and no "stopped"', async () => {
    const { events, ended } = start('', leavesTimers, 300)
    await ended

    expect(events.at(-1)).toEqual(TESTS_DONE)
    expect(sandboxes()).toHaveLength(0)
    const atTheEnd = [...events]
    await wait(400)
    expect(events).toEqual(atTheEnd)
  })

  it('leaves the sandbox in a Debug Run, and its late output still arrives', async () => {
    const { events, ended } = start('', leavesTimers, null)
    await ended

    expect(sandboxes()).toHaveLength(1)
    await pollRun(() => events.slice(events.findIndex(({ type }) => type === 'tests done'))).toEqual([
      TESTS_DONE,
      log('late'),
      { type: 'uncaught', error: expect.objectContaining({ message: 'later' }) },
    ])
  })

  it.each([
    ['at once', `void Promise.reject(new RangeError('lost'))`],
    [
      'after a few steps of its own',
      `void (async () => {
        for (let step = 0; step < 20; step += 1) await null
        throw new RangeError('lost')
      })()`,
    ],
  ])('waits for a rejection the last test left unhandled, %s', async (_, rejects) => {
    const events = await runToTestsDone('', reactProblem(`test('rejects', () => { ${rejects} })`))

    expect(events.slice(-3)).toEqual([
      { type: 'test', name: 'rejects', result: 'passed' },
      { type: 'uncaught', error: expect.objectContaining({ name: 'RangeError', message: 'lost' }) },
      TESTS_DONE,
    ])
  })

  it("keeps the wait to itself: the user's own listener hears its own rejections only", async () => {
    const events = await runToTestsDone(
      '',
      reactProblem(`
        window.addEventListener('unhandledrejection', ({ reason }) => console.log(String(reason)), true)
        test('rejects', () => { void Promise.reject('mine') })
      `),
    )

    expect(consoleTexts(events)).toEqual(['mine'])
  })
})
