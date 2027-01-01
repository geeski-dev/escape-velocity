import libraries from 'virtual:type-libraries'
import { describe, expect, it } from 'vitest'
import { createTypeChecker } from '../../runner/typeCheck/typeChecker'
import { wrongSolutionFiles } from '../wrongSolution'
import { madeUpTypes2 } from './problem'
import referenceSolution from './reference/solution.ts?raw'
import { TYPE_ROW_NAMES } from './typeRowNames'
import { wrongSolutions } from './wrongSolutions'

describe("MADE-UP-TYPES-2's type rows", () => {
  const checkTypes = createTypeChecker(libraries)
  const reference = { 'solution.ts': referenceSolution }
  const { starter, hiddenTypeTestSource } = madeUpTypes2
  const BLOCKS = TYPE_ROW_NAMES.filter((name) => name !== 'Types check')
  const namesOf = (rows: { name: string }[]) => rows.map(({ name }) => name)

  it('all pass for the reference solution', () => {
    const rows = checkTypes({ files: reference, stack: 'ts', hiddenTypeTestSource })

    expect(namesOf(rows)).toEqual(TYPE_ROW_NAMES)
    expect(namesOf(rows.filter(({ passed }) => !passed))).toEqual([])
  })

  // The hidden test passes on the starter, so these rows are what is left to do.
  it('all fail for the starter, but for "Types check"', () => {
    const rows = checkTypes({ files: starter, stack: 'ts', hiddenTypeTestSource })

    expect(namesOf(rows.filter(({ passed }) => !passed))).toEqual(BLOCKS)
  })

  it.each(wrongSolutions)(
    'fail exactly where the wrong solution says: $name',
    ({ changed, failsTypeRows }) => {
      const files = wrongSolutionFiles(reference, changed)

      const rows = checkTypes({ files, stack: 'ts', hiddenTypeTestSource })

      expect(namesOf(rows)).toEqual(TYPE_ROW_NAMES)
      expect(namesOf(rows.filter(({ passed }) => !passed))).toEqual(failsTypeRows)
    },
  )

  it('each fail for some wrong solution, "Types check" apart', () => {
    const failed = wrongSolutions.flatMap(({ failsTypeRows = [] }) => failsTypeRows)

    expect(BLOCKS.filter((name) => !failed.includes(name))).toEqual([])
  })
})
