/**
 * MADE-UP-TYPES-1's wrong solutions. Each makes one mistake and changes only one of the two files,
 * and between them they prove that every hidden test and every type row can fail. Only tests import
 * this; the pad never shows it.
 */
import type { WrongSolution } from '../../wrongSolution'
import type { TestName } from '../testNames'
import type { TypeRowName } from '../typeRowNames'
import cheersOnce from './cheersOnce/solution.ts?raw'
import forgetsCapitals from './forgetsCapitals/words.ts?raw'
import forgetsTheMark from './forgetsTheMark/words.ts?raw'
import mistypesLoud from './mistypesLoud/words.ts?raw'
import widensCheer from './widensCheer/solution.ts?raw'
import widensLoud from './widensLoud/words.ts?raw'

export const wrongSolutions: WrongSolution<TestName, TypeRowName>[] = [
  {
    name: '`loud()` leaves the word as it was written',
    changed: { 'words.ts': forgetsCapitals },
    fails: [
      '`loud()` puts the word in capitals',
      '`cheer()` says the loud word twice, with a space between',
    ],
  },
  {
    name: '`loud()` leaves out the exclamation mark',
    changed: { 'words.ts': forgetsTheMark },
    fails: [
      '`loud()` ends the word with one exclamation mark',
      '`cheer()` says the loud word twice, with a space between',
    ],
  },
  {
    name: '`cheer()` says the word once',
    changed: { 'solution.ts': cheersOnce },
    fails: ['`cheer()` says the loud word twice, with a space between'],
  },
  {
    name: '`Loud` leaves out the exclamation mark',
    changed: { 'words.ts': mistypesLoud },
    fails: [],
    failsTypeRows: [
      '`Loud` is the word in capitals, then an exclamation mark',
      "`cheer()`'s type is the very words it says",
    ],
  },
  {
    name: '`cheer()` returns a plain string',
    changed: { 'solution.ts': widensCheer },
    fails: [],
    failsTypeRows: ["`cheer()`'s type is the very words it says"],
  },
  {
    name: "`loud()` returns a plain string, which is a type error in the reference solution's other file",
    changed: { 'words.ts': widensLoud },
    fails: [],
    failsTypeRows: ['Types check'],
  },
]
