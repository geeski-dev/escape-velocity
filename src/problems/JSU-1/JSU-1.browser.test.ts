import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type RunEvent } from '../../runner/runner'
import { pollRun, trackRuns } from '../../runner/testHelpers'
import { toRunProblem } from '../problem'
import { wrongSolutionFiles } from '../wrongSolution'
import { jsu1 } from './problem'
import referenceSolution from './reference/solution.ts?raw'
import { TEST_NAMES } from './testNames'
import keepsFirstArguments from './wrongSolutions/keepsFirstArguments/solution.ts?raw'
import { wrongSolutions } from './wrongSolutions'

const { start, runToTestsDone, discardRuns } = trackRuns(createRunner())

const problem = toRunProblem(jsu1)

const reference = { 'solution.ts': referenceSolution }

const plan: RunEvent = { type: 'plan', tests: [...TEST_NAMES] }

afterEach(discardRuns)

describe("JSU-1's hidden tests, through the runner", () => {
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
    const events = await runToTestsDone(jsu1.starter['solution.ts'], problem)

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

  it('show the argument values whole when the latest arguments are not used', async () => {
    const events = await runToTestsDone(
      wrongSolutionFiles(reference, { 'solution.ts': keepsFirstArguments }),
      problem,
    )

    // chai shortens values over 40 characters by default, as both of these are.
    expect(events).toContainEqual({
      type: 'test',
      name: 'Trailing: uses the latest arguments',
      result: 'failed',
      message: 'the arguments received were not those of the last call',
      detail:
        "expected [ 'the first draft of a note to the crew', 1 ] to deeply equal [ 'the final draft of a note to the crew', 3 ]",
      error: null,
    })
  })

  it.each([
    ['exports nothing', `function debounce() {}\n`],
    ['is empty', ''],
    ['exports another name', `export function debounced() {}\n`],
  ])('do not run for a file that %s: the compile error names `debounce`', async (_, code) => {
    const { events } = start(code, problem)

    await pollRun(() => events)
      .toEqual([
        {
          type: 'compile error',
          errors: [
            {
              file: 'solution.ts',
              position: null,
              text: 'No export named debounce.',
              missingExport: true,
            },
          ],
        },
      ])
  })
})
