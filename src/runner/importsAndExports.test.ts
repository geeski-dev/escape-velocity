import { describe, expect, it } from 'vitest'
import {
  exportedNames,
  importedNames,
  isPackageImport,
  isURLImport,
  packageName,
} from './importsAndExports'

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

describe('the names a file exports', () => {
  // Each pair is what esbuild-wasm 0.28.2's metafile gave, run in Node on Dec 24 2026, for the
  // user's file built alone in the esm format: its input's format, and its output's exports.
  it.each<[string, 'cjs' | 'esm' | undefined, string[], string[]]>([
    ['exports a name', 'esm', ['remind'], ['remind']],
    ['has a default export', 'esm', ['default'], ['default']],
    ['exports only types', 'esm', [], []],
    ['is empty, or exports nothing', undefined, [], []],
    // esbuild reads each of these as CommonJS and gives it a `default` of its own making.
    ['assigns to module.exports, or ends in export =', 'cjs', ['default'], []],
  ])('are what it writes with export, when it %s', (_, format, exports, names) => {
    expect(exportedNames(format, exports)).toEqual(names)
  })
})

describe("the names the hidden test reads from the user's file", () => {
  const names = (source: string) => importedNames(source, './solution')

  it.each([
    ['a named import', `import { remind } from './solution'`, ['remind']],
    ['a renamed import', `import { remind as later } from './solution'`, ['remind']],
    ['a default import', `import remind from './solution'`, ['default']],
    ['a default import by name', `import { default as remind } from './solution'`, ['default']],
    ['an import named by a string', `import { 'remind me' as later } from './solution'`, ['remind me']],
    ['a default and a named import together', `import d, { remind } from './solution'`, ['default', 'remind']],
  ])('include %s', (_, source, expected) => {
    expect(names(source)).toEqual(expected)
  })

  it('include each read from a namespace import, in the order they appear', () => {
    const source = `
      import * as solution from './solution'
      solution.remind('a', () => {})
      console.log(solution['later'], solution.remind)
    `
    expect(names(source)).toEqual(['remind', 'later'])
  })

  it('include the names destructured from a namespace import', () => {
    const source = `
      import * as solution from './solution'
      const { remind, later: after } = solution
    `
    expect(names(source)).toEqual(['remind', 'later'])
  })

  it('include a name once, however many ways it is imported', () => {
    const source = `
      import { remind } from './solution'
      import * as solution from './solution'
      solution.remind()
    `
    expect(names(source)).toEqual(['remind'])
  })

  it.each([
    ['a side-effect import', `import './solution'`],
    ['an import of another module', `import { expect, test } from 'pad:test'`],
    ['an import of the file by another path', `import { remind } from './solution.ts'`],
    // A computed read can't be known before the code runs.
    ['a computed read from a namespace import', `import * as s from './solution'\nconst k = 'remind'\ns[k]()`],
  ])('leave out %s', (_, source) => {
    expect(names(source)).toEqual([])
  })
})
