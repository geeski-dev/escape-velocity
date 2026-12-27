import type { RunProblem } from '../../runner'
import hiddenTestSource from './hiddenTest.ts?raw'

/**
 * A fixture problem with one hidden test, which needs the fake clock. Its
 * sibling `solution.ts` passes the test and is what makes it type-check.
 */
export const oneTestProblem: RunProblem = {
  hiddenTestSource,
  requires: ['clock'],
  allowedImports: [],
  stack: 'ts',
}
