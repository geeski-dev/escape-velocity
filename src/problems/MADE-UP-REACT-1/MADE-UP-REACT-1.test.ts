import { describe, expect, it } from 'vitest'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

describe("MADE-UP-REACT-1's problem data", () => {
  // This checks what the wrong solutions say they fail. MADE-UP-REACT-1.browser.test.ts holds each to it.
  it('has a wrong solution to fail each hidden test', () => {
    const failed = new Set(wrongSolutions.flatMap(({ fails }) => fails))

    expect(TEST_NAMES.filter((name) => !failed.has(name))).toEqual([])
  })
})
