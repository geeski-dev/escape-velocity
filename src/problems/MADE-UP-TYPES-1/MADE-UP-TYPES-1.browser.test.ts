import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent } from '../../runner/runner'
import { trackRuns } from '../../runner/testHelpers'
import { toRunProblem } from '../problem'
import { wrongSolutionFiles } from '../wrongSolution'
import { madeUpTypes1 } from './problem'
import referenceSolution from './reference/solution.ts?raw'
import referenceWords from './reference/words.ts?raw'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

const { runToTestsDone, discardRuns } = trackRuns(createRunner())

// Without its type check, which has nothing to do with the hidden tests: MADE-UP-TYPES-1.test.ts has
// the type rows, and loading TypeScript here would cost every suite run a second or more.
const problem = { ...toRunProblem(madeUpTypes1), requires: [] }

const reference = { 'solution.ts': referenceSolution, 'words.ts': referenceWords }

const plan: RunEvent = { type: 'plan', tests: [...TEST_NAMES] }

afterEach(discardRuns)

describe("MADE-UP-TYPES-1's hidden tests, through the runner", () => {
  it('all pass for the reference solution', async () => {
    const events = await runToTestsDone(reference, problem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan,
      ...TEST_NAMES.map((name) => ({ type: 'test', name, result: 'passed' })),
      { type: 'tests done' },
    ])
  })

  it('all fail for the starter, which compiles and loads', async () => {
    const events = await runToTestsDone(madeUpTypes1.starter, problem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      plan,
      ...TEST_NAMES.map((name) => expect.objectContaining({ type: 'test', name, result: 'failed' })),
      { type: 'tests done' },
    ])
  })

  it.each(wrongSolutions)(
    'fail exactly where the wrong solution says: $name',
    async ({ changed, fails }) => {
      const events = await runToTestsDone(wrongSolutionFiles(reference, changed), problem)

      const namesWith = (result: 'passed' | 'failed') =>
        events.flatMap((event) =>
          event.type === 'test' && event.result === result ? [event.name] : [],
        )
      expect(namesWith('failed')).toEqual(fails)
      expect(namesWith('passed')).toEqual(TEST_NAMES.filter((name) => !fails.includes(name)))
    },
  )
})
