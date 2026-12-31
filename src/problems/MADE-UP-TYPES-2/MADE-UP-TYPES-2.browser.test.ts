import { afterEach, describe, expect, it } from 'vitest'
import { createRunner } from '../../runner/runner'
import { trackRuns } from '../../runner/testHelpers'
import { toRunProblem } from '../problem'
import { wrongSolutionFiles } from '../wrongSolution'
import { madeUpTypes2 } from './problem'
import referenceSolution from './reference/solution.ts?raw'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

const { runToTestsDone, compileErrors, discardRuns } = trackRuns(createRunner())

// Without its type check, which has nothing to do with the hidden test: MADE-UP-TYPES-2.test.ts has
// the type rows, and loading TypeScript here would cost every suite run a second or more.
const problem = { ...toRunProblem(madeUpTypes2), requires: [] }

const reference = { 'solution.ts': referenceSolution }

afterEach(discardRuns)

describe("MADE-UP-TYPES-2's one hidden test, through the runner", () => {
  it.each([
    { name: 'the reference solution', files: reference },
    { name: 'the starter', files: madeUpTypes2.starter },
    ...wrongSolutions.map(({ name, changed }) => ({
      name: `the wrong solution "${name}"`,
      files: wrongSolutionFiles(reference, changed),
    })),
  ])('passes for $name: only the type rows can fail', async ({ files }) => {
    expect(await runToTestsDone(files, problem)).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      { type: 'plan', tests: [...TEST_NAMES] },
      { type: 'test', name: TEST_NAMES[0], result: 'passed' },
      { type: 'tests done' },
    ])
  })

  // The hidden test imports the file, not a type from it, or the build would leave the file out.
  it('does not compile when the file has a syntax error', async () => {
    const [error, ...others] = await compileErrors('export interface Kettle { colour: = }', problem)

    expect(error).toMatchObject({ file: 'solution.ts', position: { line: 1 }, missingExport: false })
    expect(others).toEqual([])
  })
})
