/**
 * MADE-UP-REACT-1's wrong solutions. Each makes one mistake and changes only one of the three
 * files, and between them they prove that every hidden test can fail. Only tests import this; the
 * pad never shows it.
 */
import type { WrongSolution } from '../../wrongSolution'
import type { TestName } from '../testNames'
import buttonBetweenTheFields from './buttonBetweenTheFields/TeachForm.tsx?raw'
import ignoresEnter from './ignoresEnter/TeachForm.tsx?raw'
import ignoresTheName from './ignoresTheName/Perch.tsx?raw'
import keepsItsListener from './keepsItsListener/Perch.tsx?raw'
import saysItAtOnce from './saysItAtOnce/Perch.tsx?raw'

export const wrongSolutions: WrongSolution<TestName>[] = [
  {
    name: 'every parrot is called Polly',
    changed: { 'Perch.tsx': ignoresTheName },
    fails: ['the heading names the parrot'],
  },
  {
    name: 'the button is between the two text boxes',
    changed: { 'TeachForm.tsx': buttonBetweenTheFields },
    fails: ['Tab goes from `Word` to `How`, and each keeps what is typed in it'],
  },
  {
    name: 'the parrot says the lesson at once',
    changed: { 'Perch.tsx': saysItAtOnce },
    fails: ['a click on `Teach` makes the parrot say the lesson a second later'],
  },
  {
    name: 'the text boxes are not in a form',
    changed: { 'TeachForm.tsx': ignoresEnter },
    fails: ['Enter teaches the parrot too'],
  },
  {
    name: 'the Escape listener is never removed',
    changed: { 'Perch.tsx': keepsItsListener },
    fails: ['each press of Escape startles the parrot once'],
  },
]
