import type { RunProblem } from '../../runner'
import hiddenTest from './hiddenTest.ts?raw'

/**
 * A fixture problem with one hidden test, which needs the fake clock. Its
 * sibling `solution.ts` passes the test and is what makes it type-check.
 */
export const oneTestProblem: RunProblem = {
  hiddenTest,
  requires: ['clock'],
}
