/**
 * MADE-UP-TYPES-2's wrong solutions. Each gets one type wrong, and between them they prove that
 * every block of the hidden type test can fail. None fails the hidden test, which only loads the
 * file. Only tests import this; the pad never shows it.
 */
import type { WrongSolution } from '../../wrongSolution'
import type { TestName } from '../testNames'
import type { TypeRowName } from '../typeRowNames'
import alwaysNamed from './alwaysNamed/solution.ts?raw'
import anyColour from './anyColour/solution.ts?raw'
import litresAsText from './litresAsText/solution.ts?raw'

export const wrongSolutions: WrongSolution<TestName, TypeRowName>[] = [
  {
    name: 'a kettle can be any colour',
    changed: { 'solution.ts': anyColour },
    fails: [],
    failsTypeRows: ['A kettle is red or blue'],
  },
  {
    name: 'the litres are text',
    changed: { 'solution.ts': litresAsText },
    fails: [],
    failsTypeRows: ['A kettle holds a number of litres'],
  },
  {
    name: 'every kettle must have a name',
    changed: { 'solution.ts': alwaysNamed },
    fails: [],
    failsTypeRows: ['A kettle can have a name, or none'],
  },
]
