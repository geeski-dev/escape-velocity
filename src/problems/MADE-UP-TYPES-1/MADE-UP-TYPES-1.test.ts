import libraries from 'virtual:type-libraries'
import { describe, expect, it } from 'vitest'
import { createTypeChecker } from '../../runner/typeCheck/typeChecker'
import { wrongSolutionFiles } from '../wrongSolution'
import { madeUpTypes1 } from './problem'
import referenceSolution from './reference/solution.ts?raw'
import referenceWords from './reference/words.ts?raw'
import { TEST_NAMES } from './testNames'
import { TYPE_ROW_NAMES } from './typeRowNames'
import { wrongSolutions } from './wrongSolutions'

describe("MADE-UP-TYPES-1's problem data", () => {
  // This checks what the wrong solutions say they fail. MADE-UP-TYPES-1.browser.test.ts holds each to it.
  it('has a wrong solution to fail each hidden test', () => {
    const failed = new Set(wrongSolutions.flatMap(({ fails }) => fails))

    expect(TEST_NAMES.filter((name) => !failed.has(name))).toEqual([])
  })

  // What this problem is for: a wrong solution that runs only with the reference solution's other file.
  it('has a wrong solution that changes only its second file', () => {
    expect(wrongSolutions.map(({ changed }) => Object.keys(changed))).toContainEqual(['words.ts'])
  })
})

describe("MADE-UP-TYPES-1's type rows", () => {
  const checkTypes = createTypeChecker(libraries)
  const reference = { 'solution.ts': referenceSolution, 'words.ts': referenceWords }
  const { hiddenTypeTestSource } = madeUpTypes1
  const namesOf = (rows: { name: string }[]) => rows.map(({ name }) => name)

  it('all pass for the reference solution', () => {
    const rows = checkTypes({ files: reference, stack: 'ts', hiddenTypeTestSource })

    expect(namesOf(rows)).toEqual(TYPE_ROW_NAMES)
    expect(namesOf(rows.filter(({ passed }) => !passed))).toEqual([])
  })

  it.each(wrongSolutions)(
    'fail exactly where the wrong solution says: $name',
    ({ changed, failsTypeRows = [] }) => {
      const files = wrongSolutionFiles(reference, changed)

      const rows = checkTypes({ files, stack: 'ts', hiddenTypeTestSource })

      expect(namesOf(rows)).toEqual(TYPE_ROW_NAMES)
      expect(namesOf(rows.filter(({ passed }) => !passed))).toEqual(failsTypeRows)
    },
  )

  it('each fail for some wrong solution, and "Types check" alone for one', () => {
    const failed = wrongSolutions.map(({ failsTypeRows = [] }) => failsTypeRows)

    expect(TYPE_ROW_NAMES.filter((name) => !failed.flat().includes(name))).toEqual([])
    expect(failed).toContainEqual(['Types check'])
  })
})
