/**
 * JSU-1's wrong solutions. Each makes one mistake, and between them they prove that every hidden
 * test can fail. Only tests import this; the pad never shows it.
 */
import flushFiresWithNothingPending from './flushFiresWithNothingPending.ts?raw'
import keepsFirstArguments from './keepsFirstArguments.ts?raw'
import leadingDropsArguments from './leadingDropsArguments.ts?raw'
import losesThis from './losesThis.ts?raw'
import noDebouncing from './noDebouncing.ts?raw'
import singleCallFiresTwice from './singleCallFiresTwice.ts?raw'
import storesTimerNotArgs from './storesTimerNotArgs.ts?raw'
import type { TestName } from '../testNames'

export interface WrongSolution {
  name: string
  source: string
  /** The names of the hidden tests it fails, in order. It passes all the others. */
  fails: TestName[]
}

export const wrongSolutions: WrongSolution[] = [
  {
    name: 'no debouncing at all',
    source: noDebouncing,
    fails: [
      'Trailing: fires once, `wait` ms after the last call of a burst',
      'Leading: fires only on the first call of each burst, with its arguments and `this`',
      '`cancel()` drops the pending call',
      "`flush()` runs the pending call now, and it doesn't fire again later",
    ],
  },
  {
    name: 'an arrow-function wrapper that loses `this`',
    source: losesThis,
    fails: [
      'Trailing: keeps `this`',
      'Leading: fires only on the first call of each burst, with its arguments and `this`',
      "`flush()` runs the pending call now, and it doesn't fire again later",
    ],
  },
  {
    name: 'stores the timer id but not the arguments',
    source: storesTimerNotArgs,
    fails: ["`flush()` runs the pending call now, and it doesn't fire again later"],
  },
  {
    name: '`flush()` fires with nothing pending',
    source: flushFiresWithNothingPending,
    fails: ['`cancel()` drops the pending call', '`flush()` does nothing when nothing is pending'],
  },
  {
    name: "keeps the arguments of a burst's first call",
    source: keepsFirstArguments,
    fails: ['Trailing: uses the latest arguments'],
  },
  {
    name: 'with both edges on, a single call fires twice',
    source: singleCallFiresTwice,
    fails: ['Leading and trailing: a single call fires once'],
  },
  {
    name: 'the leading call drops its arguments',
    source: leadingDropsArguments,
    fails: ['Leading: fires only on the first call of each burst, with its arguments and `this`'],
  },
]
