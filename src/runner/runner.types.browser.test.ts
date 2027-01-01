import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRunner, type RunEvent, type RunProblem } from './runner'
import { NO_TESTS, pollRun, STOPPED, TESTS_DONE, trackRuns } from './testHelpers'

// When a Run checks types, and what becomes of a check whose Run is over. What the rows say is
// tested in typeCheck/typeChecker.test.ts.

const { start, runToTestsDone, discardRuns } = trackRuns(createRunner())

afterEach(() => {
  discardRuns()
  vi.restoreAllMocks()
})

// MADE UP FOR TESTS.
const TYPED: RunProblem = {
  ...NO_TESTS,
  requires: ['typecheck'],
  hiddenTypeTestSource: `
    import type { Lamp } from './solution'
    typeTest('is lit', () => { const lit: Lamp['lit'] = true })`,
}
const LAMP = `export interface Lamp { lit: boolean }`
const LAMP_ROWS: RunEvent = {
  type: 'types',
  rows: [
    { name: 'Types check', passed: true, messages: [] },
    { name: 'is lit', passed: true, messages: [] },
  ],
}

/** Each of these takes TypeScript about a second or more, so all of them outlast any test here. */
const SLOW_TYPES = Array.from('cdefghijklmnopqrstuvwxyz', (letter) => {
  const depth = `[${Array(17).fill('0').join(', ')}]`
  return `export type Tree_${letter}<Depth extends 0[], Path extends string = ''> =
    Depth extends [0, ...infer Rest extends 0[]]
      ? Tree_${letter}<Rest, \`\${Path}${letter}\`> | Tree_${letter}<Rest, \`\${Path}b\`>
      : Path
  export const slow_${letter}: Tree_${letter}<${depth}> = '' as Tree_${letter}<${depth}>`
}).join('\n')

const typeEvents = (events: RunEvent[]) => events.filter(({ type }) => type === 'types')

describe('a Run of a problem that requires `typecheck`', () => {
  it('emits "types" once, with the rows, beside all that it emits without it', async () => {
    const { events } = start(LAMP, TYPED)

    await pollRun(() => typeEvents(events)).toEqual([LAMP_ROWS])
    await pollRun(() => events).toContainEqual(TESTS_DONE)
    expect(events.filter(({ type }) => type !== 'types')).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      { type: 'plan', tests: [] },
      TESTS_DONE,
    ])
  })
})

describe('a Run of a `react-ts` problem that requires `typecheck`', () => {
  it("checks JSX by React's types, in the user's files and in the hidden type test", async () => {
    // MADE UP FOR TESTS.
    const problem: RunProblem = {
      ...TYPED,
      stack: 'react-ts',
      allowedImports: ['react'],
      hiddenTestSource: `import './App'`,
      hiddenTypeTestSource: `
        import { App } from './App'
        typeTest('takes a name', () => { void (<App name="Polly" />) })
        typeTest('takes an age', () => { void (<App name="Polly" age={3} />) })`,
    }
    const app = `
      import { useState } from 'react'
      export function App({ name }: { name: string }) {
        const [count, setCount] = useState(0)
        return <button onClick={() => setCount(count + 1)}>{name}: {count}</button>
      }`

    const { events } = start({ 'App.tsx': app }, problem)

    await pollRun(() => typeEvents(events)).toEqual([
      {
        type: 'types',
        rows: [
          { name: 'Types check', passed: true, messages: [] },
          { name: 'takes a name', passed: true, messages: [] },
          { name: 'takes an age', passed: false, messages: [] },
        ],
      },
    ])
  })
})

it('a Run of any other problem checks no types, and starts no Worker', async () => {
  const workers = vi.spyOn(window, 'Worker')

  const events = await runToTestsDone(LAMP, { ...TYPED, requires: [] })

  expect(typeEvents(events)).toEqual([])
  expect(workers).not.toHaveBeenCalled()
})

describe('a check that has finished', () => {
  it('leaves its Worker for the next Run', async () => {
    const first = start(LAMP, TYPED)
    await pollRun(() => typeEvents(first.events)).toEqual([LAMP_ROWS])
    const workers = vi.spyOn(window, 'Worker')

    first.handle.discard()
    const second = start(LAMP, TYPED)
    // Late, and again: the Worker is the second Run's by now.
    first.handle.discard()

    await pollRun(() => typeEvents(second.events)).toEqual([LAMP_ROWS])
    expect(workers).not.toHaveBeenCalled()
  })
})

describe('a slow check', () => {
  it('holds up neither "tests done" nor the next Run, however its own Run ends', async () => {
    const slow = { 'solution.ts': LAMP, 'slow.ts': SLOW_TYPES }
    const replaced = start(slow, TYPED)
    await replaced.ended
    expect(replaced.events.at(-1)).toEqual(TESTS_DONE)

    const broken = start({ ...slow, 'solution.ts': 'const broken = = 2' }, TYPED)
    await broken.ended

    const discarded = start(slow, TYPED)
    await discarded.ended
    discarded.handle.discard()

    // Each check that is ended leaves a new Worker, and TypeScript takes it far longer to load than
    // this cutoff. So these rows come after "stopped". One Worker does the checks in turn: rows of
    // the Runs above would be in before these.
    const last = start(LAMP, TYPED, 1)
    await pollRun(() => typeEvents(last.events)).toEqual([LAMP_ROWS])
    expect(last.events.slice(-2)).toEqual([STOPPED, LAMP_ROWS])
    expect(typeEvents(replaced.events)).toEqual([])
    expect(broken.events).toEqual([{ type: 'compile error', errors: [expect.anything()] }])
    expect(typeEvents(discarded.events)).toEqual([])
  })
})
