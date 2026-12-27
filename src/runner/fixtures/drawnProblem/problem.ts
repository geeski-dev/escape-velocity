import type { RunProblem } from '../../runner'
import hiddenTestSource from './hiddenTest.ts?raw'

/**
 * A made-up `react-ts` problem whose hidden tests ask whether the test sandbox is really
 * drawn. They use no React and nothing of the user's, so any code passes them. It doesn't
 * require the clock, which would fake animation frames.
 */
export const drawnProblem: RunProblem = {
  hiddenTestSource,
  requires: [],
  allowedImports: [],
  stack: 'react-ts',
}
