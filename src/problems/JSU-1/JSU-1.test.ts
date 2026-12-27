import { describe, expect, it } from 'vitest'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

describe("JSU-1's problem data", () => {
  // This checks the list, not hiddenTest.ts, which Node can't load. JSU-1.browser.test.ts holds the
  // list to the names a real Run reports, so together they check the hidden tests themselves.
  it('has eight hidden tests', () => {
    expect(TEST_NAMES).toHaveLength(8)
  })

  // This checks what the wrong solutions say they fail. JSU-1.browser.test.ts holds each to it.
  it('has a wrong solution to fail each hidden test', () => {
    const failed = new Set(wrongSolutions.flatMap(({ fails }) => fails))

    expect(TEST_NAMES.filter((name) => !failed.has(name))).toEqual([])
  })
})
