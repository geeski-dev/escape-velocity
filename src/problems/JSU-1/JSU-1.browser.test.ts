import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent } from '../../runner/runner'
import { runStarter } from '../../runner/testHelpers'
import { toRunProblem } from '../problem'
import { jsu1 } from './problem'
import referenceSolution from './solution.ts?raw'
import { TEST_NAMES } from './testNames'

const { start, runToTestsDone, discardRuns } = runStarter(createRunner())

const problem = toRunProblem(jsu1)

const plan: RunEvent = { type: 'plan', tests: TEST_NAMES }

afterEach(discardRuns)

describe("JSU-1's hidden tests, through the runner", () => {
  it('all pass for the reference solution', async () => {
    const events = await runToTestsDone(referenceSolution, problem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan,
      ...TEST_NAMES.map((name) => ({ type: 'test', name, result: 'passed' })),
      { type: 'tests done' },
    ])
  })

  it('all fail for the starter, which compiles and loads', async () => {
    const events = await runToTestsDone(jsu1.starter, problem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan,
      ...TEST_NAMES.map((name) => expect.objectContaining({ type: 'test', name, result: 'failed' })),
      { type: 'tests done' },
    ])
  })

  it.each([
    ['exports nothing', `function debounce() {}\n`],
    ['is empty', ''],
    ['exports another name', `export function debounced() {}\n`],
  ])('do not run for a file that %s: the compile error names `debounce`', async (_, code) => {
    const { events } = start(code, problem)

    await expect
      .poll(() => events)
      .toEqual([
        {
          type: 'compile error',
          errors: [{ file: 'solution.ts', position: null, text: 'No export named `debounce`.' }],
        },
      ])
  })
})
