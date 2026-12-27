/**
 * JSU-1's wrong solutions. Each makes one mistake, and between them they prove that every hidden
 * test can fail. Only tests import this; the pad never shows it.
 */
import flushFiresWithNothingPending from './flushFiresWithNothingPending/solution.ts?raw'
import keepsFirstArguments from './keepsFirstArguments/solution.ts?raw'
import leadingDropsArguments from './leadingDropsArguments/solution.ts?raw'
import losesThis from './losesThis/solution.ts?raw'
import noDebouncing from './noDebouncing/solution.ts?raw'
import singleCallFiresTwice from './singleCallFiresTwice/solution.ts?raw'
import storesTimerNotArgs from './storesTimerNotArgs/solution.ts?raw'
import type { FileTexts } from '../../../runner/runner'
import type { TestName } from '../testNames'

export interface WrongSolution {
  name: string
  /** Only the files it changes. The others are the reference solution's. */
  changed: FileTexts
  /** The names of the hidden tests it fails, in order. It passes all the others. */
  fails: TestName[]
}

export const wrongSolutions: WrongSolution[] = [
  {
    name: 'no debouncing at all',
    changed: { 'solution.ts': noDebouncing },
    fails: [
      'Trailing: fires once, `wait` ms after the last call of a burst',
      'Leading: fires only on the first call of each burst, with its arguments and `this`',
      '`cancel()` drops the pending call',
      "`flush()` runs the pending call now, and it doesn't fire again later",
    ],
  },
  {
    name: 'an arrow-function wrapper that loses `this`',
    changed: { 'solution.ts': losesThis },
    fails: [
      'Trailing: keeps `this`',
      'Leading: fires only on the first call of each burst, with its arguments and `this`',
      "`flush()` runs the pending call now, and it doesn't fire again later",
    ],
  },
  {
    name: 'stores the timer id but not the arguments',
    changed: { 'solution.ts': storesTimerNotArgs },
    fails: ["`flush()` runs the pending call now, and it doesn't fire again later"],
  },
  {
    name: '`flush()` fires with nothing pending',
    changed: { 'solution.ts': flushFiresWithNothingPending },
    fails: ['`cancel()` drops the pending call', '`flush()` does nothing when nothing is pending'],
  },
  {
    name: "keeps the arguments of a burst's first call",
    changed: { 'solution.ts': keepsFirstArguments },
    fails: ['Trailing: uses the latest arguments'],
  },
  {
    name: 'with both edges on, a single call fires twice',
    changed: { 'solution.ts': singleCallFiresTwice },
    fails: ['Leading and trailing: a single call fires once'],
  },
  {
    name: 'the leading call drops its arguments',
    changed: { 'solution.ts': leadingDropsArguments },
    fails: ['Leading: fires only on the first call of each burst, with its arguments and `this`'],
  },
]
