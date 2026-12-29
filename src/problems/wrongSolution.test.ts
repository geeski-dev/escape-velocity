import { describe, expect, it } from 'vitest'
import { wrongSolutionFiles } from './wrongSolution'

// MADE UP FOR TESTS: these are not a problem's files.
const REFERENCE = { 'solution.ts': 'right', 'words.ts': 'right words', 'App.css': 'right styles' }

describe("a wrong solution's files", () => {
  it("are the ones it changes, and the reference solution's for the rest", () => {
    expect(wrongSolutionFiles(REFERENCE, { 'words.ts': 'wrong words' })).toEqual({
      'solution.ts': 'right',
      'words.ts': 'wrong words',
      'App.css': 'right styles',
    })
  })

  it('are all its own when it changes every file', () => {
    const changed = { 'solution.ts': 'wrong', 'words.ts': 'wrong words', 'App.css': 'wrong styles' }

    expect(wrongSolutionFiles(REFERENCE, changed)).toEqual(changed)
  })

  it('keep a file it empties empty', () => {
    expect(wrongSolutionFiles(REFERENCE, { 'App.css': '' })['App.css']).toBe('')
  })

  it("leave the reference solution's own files as they were", () => {
    const reference = { ...REFERENCE }

    wrongSolutionFiles(reference, { 'solution.ts': 'wrong' })

    expect(reference).toEqual(REFERENCE)
  })
})
