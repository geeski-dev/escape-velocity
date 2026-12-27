import { describe, expect, it } from 'vitest'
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

// Every source file's text, by its path from here.
const SOURCES = import.meta.glob<string>('../**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** The files, other than tests, that import the module which reads every reference solution. */
function importersOutsideTests(sources: Record<string, string>): string[] {
  // A quoted path that ends at the module, with or without `.ts`: an import, however it is written.
  const importsIt = /['"`]([^'"`\n]*\/)?problemFolders(\.ts)?['"`]/
  return Object.entries(sources)
    .filter(([path, text]) => !/\.test\.tsx?$/.test(path) && importsIt.test(text))
    .map(([path]) => path)
}

describe('the module that reads every reference solution', () => {
  // MADE UP FOR TESTS: no such files exist.
  it('is found in a file that imports it, unless that file is a test', () => {
    const sources = {
      '../pad/MadeUp.tsx': "import { PROBLEM_FOLDERS } from '../problems/problemFolders'",
      './madeUp.ts': 'const folders = await import("./problemFolders.ts")',
      './madeUpAgain.ts': "export * from './problemFolders'",
      './madeUp.test.ts': "import { readFiles } from './problemFolders'",
      '../pad/MadeUp.browser.test.tsx': "import { readFiles } from '../problems/problemFolders'",
      './madeUpOther.ts': "import { problemDataErrors } from './problemDataErrors'",
    }

    expect(importersOutsideTests(sources)).toEqual([
      '../pad/MadeUp.tsx',
      './madeUp.ts',
      './madeUpAgain.ts',
    ])
  })

  // What keeps a solution's text out of the build: this module loads them all.
  it('is imported by tests only', () => {
    expect(Object.keys(SOURCES)).toContain('./problemFolders.ts')
    expect(importersOutsideTests(SOURCES)).toEqual([])
  })
})
