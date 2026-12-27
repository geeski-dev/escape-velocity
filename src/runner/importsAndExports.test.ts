import { describe, expect, it } from 'vitest'
import {
  exportedNames,
  importedNames,
  isPackageImport,
  namesExportedBy,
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

describe('the names a built file really exports', () => {
  // Each code is what esbuild-wasm 0.28.2 wrote, run in Node on Dec 27 2026, for `solution.ts`
  // built as an entry point in the esm format. The comment above each says what the file held.
  it('are the names its code exports, each under the name it is exported by', () => {
    // export { triple, dbl, dbl as twice, default as d } from './helpers.ts'
    // export const own = 1
    // `helpers.ts` exports only `dbl`. The metafile listed d, dbl, own, triple and twice.
    const code = `// pad:helpers.ts
function dbl() {
}

// pad:solution.ts
var own = 1;
export {
  dbl,
  own,
  dbl as twice
};
`
    expect(namesExportedBy(code)).toEqual(['dbl', 'own', 'twice'])
  })

  it('include a default export, a class and names taken out of an object', () => {
    // const o = { a: 1, b: [2] }
    // export const { a, b: [c] } = o
    // export class K {}
    // export default function () {}
    const code = `// pad:solution.ts
var o = { a: 1, b: [2] };
var { a, b: [c] } = o;
var K = class {
};
function solution_default() {
}
export {
  K,
  a,
  c,
  solution_default as default
};
`
    expect(namesExportedBy(code)).toEqual(['K', 'a', 'c', 'default'])
  })

  it('are none when the file only re-exports names the other file lacks', () => {
    // import { triple } from './helpers'
    // export { triple }
    // esbuild wrote no code at all. The metafile listed triple.
    expect(namesExportedBy('')).toEqual([])
  })
})

describe("the names the hidden test reads from the user's file", () => {
  const names = (source: string) => importedNames(source, ['./solution'])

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

  it('include what is imported by any of the paths, in the order they appear', () => {
    const source = `
      import { later } from './solution.ts'
      import { remind } from './solution'
      import { other } from './other'
    `
    expect(importedNames(source, ['./solution', './solution.ts'])).toEqual(['later', 'remind'])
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
