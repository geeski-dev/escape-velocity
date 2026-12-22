import type { RunProblem } from '../../runner'
import hiddenTest from './hiddenTest.ts?raw'

/**
 * A fixture problem whose one hidden test awaits a promise. It requires no
 * capability, so its timers are real. Its sibling `solution.ts` passes the test
 * and is what makes it type-check.
 */
export const awaitingProblem: RunProblem = {
  hiddenTest,
  requires: [],
}
