import { describe, expect, it } from 'vitest'
import { isPackageImport, isURLImport, missingExportName, packageName } from './importsAndExports'

describe('an import path', () => {
  it.each([
    '//esm.sh/left-pad',
    'https://esm.sh/left-pad',
    'http://esm.sh/left-pad',
    'HTTPS://esm.sh/left-pad',
    'https:esm.sh/left-pad',
    'data:text/javascript,export default 1',
  ])('names a URL: %s', (importPath) => {
    expect(isURLImport(importPath)).toBe(true)
  })

  it.each(['left-pad', '@acme/strings', 'pad:test', 'node:fs', './solution', '/solution.ts'])(
    'does not name a URL: %s',
    (importPath) => {
      expect(isURLImport(importPath)).toBe(false)
    },
  )

  it.each(['left-pad', 'left-pad/lib/index.js', '@acme/strings', 'pad:test', 'node:fs'])(
    'names a package: %s',
    (importPath) => {
      expect(isPackageImport(importPath)).toBe(true)
    },
  )

  it.each(['./solution', '../solution', '.', '/solution.ts'])(
    'names a file, not a package: %s',
    (importPath) => {
      expect(isPackageImport(importPath)).toBe(false)
    },
  )

  it.each([
    ['left-pad', 'left-pad'],
    ['left-pad/lib/index.js', 'left-pad'],
    ['@acme/strings', '@acme/strings'],
    ['@acme/strings/pad', '@acme/strings'],
    ['pad:test', 'pad:test'],
  ])('%s belongs to the package %s', (importPath, name) => {
    expect(packageName(importPath)).toBe(name)
  })
})

describe('the export an esbuild message says a file lacks', () => {
  // esbuild-wasm 0.28.2's own texts for the one-test problem, whose hidden test imports
  // `remind`, as runner.importsAndExports.browser.test.ts first received them.
  const NO_MATCHING_EXPORT = 'No matching export in "pad:solution.ts" for import "remind"'
  const ALWAYS_UNDEFINED =
    'Import "remind" will always be undefined because the file "pad:solution.ts" has no exports'

  it.each([
    ['the error for a file that exports other names', NO_MATCHING_EXPORT],
    ['the warning for a file that exports nothing', ALWAYS_UNDEFINED],
  ])('is named by %s', (_, text) => {
    expect(missingExportName(text, 'pad:solution.ts')).toBe('remind')
  })

  it.each([NO_MATCHING_EXPORT, ALWAYS_UNDEFINED])(
    'is not read from a message about another file: %s',
    (text) => {
      expect(missingExportName(text, 'pad:hidden-test.ts')).toBeUndefined()
    },
  )

  // Both are esbuild-wasm 0.28.2's own texts, from the runner's browser tests.
  it.each(['Unexpected "="', 'Could not resolve "left-pad"'])(
    'is not read from a message that says something else: %s',
    (text) => {
      expect(missingExportName(text, 'pad:solution.ts')).toBeUndefined()
    },
  )
})
