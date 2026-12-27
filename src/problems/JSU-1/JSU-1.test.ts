import { describe, expect, it } from 'vitest'
import { jsu1 } from './problem'
import { TEST_NAMES } from './testNames'
import { wrongSolutions } from './wrongSolutions'

const withoutWhitespace = (text: string) => text.replace(/\s/g, '')

describe("JSU-1's problem data", () => {
  // Nothing type-checks the starter, so this is what keeps the two from drifting apart.
  it("has the manifest's contract, exactly, in the starter", () => {
    const { manifest, starter } = jsu1

    expect(withoutWhitespace(starter['solution.ts'])).toContain(withoutWhitespace(manifest.contract))
  })

  // This checks the list, not hiddenTest.ts, which Node can't load. JSU-1.browser.test.ts holds the
  // list to the names a real Run reports, so together they check the hidden tests themselves.
  it('has eight hidden tests, each with a name of its own', () => {
    expect(TEST_NAMES).toHaveLength(8)
    expect(new Set(TEST_NAMES).size).toBe(TEST_NAMES.length)
  })
  // This checks what the wrong solutions say they fail. JSU-1.browser.test.ts holds each to it.
  it('has a wrong solution to fail each hidden test', () => {
    const failed = new Set(wrongSolutions.flatMap(({ fails }) => fails))

    expect(TEST_NAMES.filter((name) => !failed.has(name))).toEqual([])
  })
})
