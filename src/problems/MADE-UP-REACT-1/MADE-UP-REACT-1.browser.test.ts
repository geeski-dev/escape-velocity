import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent } from '../../runner/runner'
import { trackRuns } from '../../runner/testHelpers'
import { toRunProblem } from '../problem'
import { wrongSolutionFiles } from '../wrongSolution'
import { madeUpReact1 } from './problem'
import referenceApp from './reference/App.tsx?raw'
import referencePerch from './reference/Perch.tsx?raw'
import referenceTeachForm from './reference/TeachForm.tsx?raw'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

const { runToTestsDone, discardRuns } = trackRuns(createRunner())

const problem = toRunProblem(madeUpReact1)

const reference = {
  'App.tsx': referenceApp,
  'Perch.tsx': referencePerch,
  'TeachForm.tsx': referenceTeachForm,
}

const plan: RunEvent = { type: 'plan', tests: [...TEST_NAMES] }

afterEach(discardRuns)

describe("MADE-UP-REACT-1's hidden tests, through the runner", () => {
  // Every event is listed, so this also shows that React logs no error and no warning.
  it('all pass for the reference solution, which logs nothing', async () => {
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
    const events = await runToTestsDone(madeUpReact1.starter, problem)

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
