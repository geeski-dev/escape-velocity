import { describe, expect, it } from 'vitest'
import { jsu1 } from './problem'
import { TEST_NAMES } from './testNames'

const withoutWhitespace = (text: string) => text.replace(/\s/g, '')

describe("JSU-1's problem data", () => {
  // Nothing type-checks the starter, so this is what keeps the two from drifting apart.
  it("has the manifest's contract, exactly, in the starter", () => {
    const { manifest, starter } = jsu1

    expect(withoutWhitespace(starter)).toContain(withoutWhitespace(manifest.contract))
  })

  // This checks the list, not hiddenTest.ts, which Node can't load. JSU-1.browser.test.ts holds the
  // list to the names a real Run reports, so together they check the hidden tests themselves.
  it('has eight hidden tests, each with a name of its own', () => {
    expect(TEST_NAMES).toHaveLength(8)
    expect(new Set(TEST_NAMES).size).toBe(TEST_NAMES.length)
  })
})
