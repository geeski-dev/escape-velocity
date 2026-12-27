import { expect, it } from 'vitest'
import { readFiles } from './problemFolders'

// MADE-UP-NESTED is made up for this test. It has no manifest, so it is not a problem.
it('reads a file that is in a folder of its own, under its path, so that the rules can refuse it', () => {
  const nested = { 'folder/nested.ts': expect.stringContaining('MADE UP FOR TESTS') }

  expect(readFiles('MADE-UP-NESTED')).toEqual({
    starter: nested,
    reference: nested,
    wrongSolutions: { wrong: nested },
  })
})
