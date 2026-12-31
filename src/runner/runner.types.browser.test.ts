import { afterEach, describe, expect, it, vi } from 'vitest'
import { createRunner, type RunEvent, type RunProblem } from './runner'
import { NO_TESTS, pollRun, TESTS_DONE, trackRuns } from './testHelpers'

// When a Run checks types, and what becomes of a check whose Run is over. What the rows say is
// tested in typeCheck/typeChecker.test.ts.

const { start, runToTestsDone, compileErrors, discardRuns } = trackRuns(createRunner())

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

  it('emits "tests done" without waiting for a slow check', async () => {
    const events = await runToTestsDone(`${LAMP}\n${SLOW_TYPES}`, TYPED)

    expect(typeEvents(events)).toEqual([])
  })

  it('emits "types" after "stopped" too, when the cutoff comes first', async () => {
    // The first check in a new Worker, which has TypeScript to load, takes far longer than this.
    start(`${LAMP}\n${SLOW_TYPES}`, TYPED).handle.discard()
    const { events } = start(LAMP, TYPED, 1)

    await pollRun(() => typeEvents(events)).toEqual([LAMP_ROWS])
    expect(events.at(-1)).toEqual(LAMP_ROWS)
    expect(events).toContainEqual({ type: 'stopped' })
  })

  it('emits a compile error alone when the files do not compile', async () => {
    const problem = { ...TYPED, hiddenTypeTestSource: undefined }
    expect(await compileErrors('const broken = = 2', problem)).toHaveLength(1)
    const broken = start('const broken = = 2', problem)
    await broken.ended

    // One Worker does the checks in turn, so an old one's rows would be in before these.
    const next = start(LAMP, TYPED)
    await pollRun(() => typeEvents(next.events)).toEqual([LAMP_ROWS])

    expect(broken.events).toEqual([{ type: 'compile error', errors: [expect.anything()] }])
  })
})

it('a Run of any other problem checks no types, and starts no Worker', async () => {
  const workers = vi.spyOn(window, 'Worker')

  const events = await runToTestsDone(LAMP, { ...TYPED, requires: [] })

  expect(typeEvents(events)).toEqual([])
  expect(workers).not.toHaveBeenCalled()
})

describe('a check whose Run is over', () => {
  it.each<[string, (first: ReturnType<typeof start>) => void]>([
    ['another Run starts', () => {}],
    ['its Run is discarded', ({ handle }) => handle.discard()],
  ])('never holds up the next, when %s', async (_, end) => {
    const first = start(`${LAMP}\n${SLOW_TYPES}`, TYPED)
    await first.ended

    end(first)
    const second = start(LAMP, TYPED)

    await pollRun(() => typeEvents(second.events)).toEqual([LAMP_ROWS])
    expect(typeEvents(first.events)).toEqual([])
  })

  it('leaves its Worker for the next Run if it had finished', async () => {
    const first = start(LAMP, TYPED)
    await pollRun(() => typeEvents(first.events)).toEqual([LAMP_ROWS])
    const workers = vi.spyOn(window, 'Worker')

    first.handle.discard()
    const second = start(LAMP, TYPED)

    await pollRun(() => typeEvents(second.events)).toEqual([LAMP_ROWS])
    expect(workers).not.toHaveBeenCalled()
  })
})
