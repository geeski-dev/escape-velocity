import { describe, expect, it } from 'vitest'
import { fileNameError, resolveImport, importPathsOf } from './fileRules'

describe('a file name on its own', () => {
  it.each(['App.tsx', 'solution.ts', 'App.css', 'App.hooks.ts', 'main.tsx'])(
    'is accepted: %s',
    (name) => {
      expect(fileNameError(name)).toBeNull()
    },
  )

  it.each(['notes.md', 'App.js', 'App.jsx', 'data.json', 'App', '', '.ts', 'App.ts '])(
    'is refused without a name and one of the three extensions: "%s"',
    (name) => {
      expect(fileNameError(name)).toBe(`"${name}" is not a name ending in .ts, .tsx or .css.`)
    },
  )

  it.each(['..ts', ' .ts', '...tsx', ' .hooks.ts', '.hooks.ts', '\t.css'])(
    'is refused with nothing, or only spaces, before its first dot: "%s"',
    (name) => {
      expect(fileNameError(name)).toBe(`"${name}" is not a name ending in .ts, .tsx or .css.`)
    },
  )

  it.each(['components/Card.tsx', '../App.tsx', './App.tsx', 'styles\\App.css'])(
    'is refused in a folder: %s',
    (name) => {
      expect(fileNameError(name)).toBe(`"${name}" is in a folder: files are flat.`)
    },
  )

  // TypeScript reads `App.d.css.ts` as the types of `App.css`.
  it.each(['Name.d.ts', 'App.d.ts', 'App.D.ts', 'App.d.css.ts'])(
    'is refused as a declaration file: %s',
    (name) => {
      expect(fileNameError(name)).toBe(
        `"${name}" is a declaration file, which has types but no code.`,
      )
    },
  )
})

describe('a name the build uses itself', () => {
  it.each([
    'hidden-test.ts',
    'hidden-test.tsx',
    'Hidden-Test.ts',
    'hidden-type-test.ts',
    'hidden-type-test.tsx',
    'pad:test',
  ])('is refused: %s', (name) => {
    expect(fileNameError(name)).toBe(`"${name}" is a reserved name.`)
  })
})

describe('a name beside the other files', () => {
  it.each([
    ['App.css', 'App.tsx'],
    ['App.tsx', 'App.css'],
    ['App.hooks.ts', 'App.tsx'],
    ['main.tsx', 'App.tsx'],
  ])('is accepted when nothing could mean both: %s beside %s', (name, other) => {
    expect(fileNameError(name, [other])).toBeNull()
  })

  it.each([
    ['App.tsx', 'App.tsx'],
    ['app.tsx', 'App.tsx'],
    ['app.css', 'App.css'],
  ])('is refused when it is the same name, ignoring case: %s beside %s', (name, other) => {
    expect(fileNameError(name, ['main.tsx', other])).toBe(`"${name}" is the same name as "${other}".`)
  })

  it.each([
    ['App.ts', 'App.tsx'],
    ['App.tsx', 'App.ts'],
    ['app.ts', 'App.tsx'],
    ['App.css.ts', 'App.css'],
    ['App.css', 'App.css.ts'],
    ['App.tsx.ts', 'App.tsx'],
  ])('is refused when one import could mean both: %s beside %s', (name, other) => {
    expect(fileNameError(name, ['main.tsx', other])).toBe(
      `"${name}" clashes with "${other}": one import could mean either.`,
    )
  })
})

describe('a relative import', () => {
  const names = ['solution.ts', 'helpers.ts', 'App.tsx', 'App.css', 'App.hooks.ts']

  it.each([
    ['./helpers', 'helpers.ts'],
    ['./helpers.ts', 'helpers.ts'],
    ['./App', 'App.tsx'],
    ['./App.tsx', 'App.tsx'],
    ['./App.css', 'App.css'],
    ['./App.hooks', 'App.hooks.ts'],
  ])('finds a file by its name, and a script without its extension: %s', (importPath, file) => {
    expect(resolveImport(importPath, names)).toEqual({ file })
  })

  it.each([
    ['helpers.ts', ['./helpers.ts', './helpers']],
    ['App.tsx', ['./App.tsx', './App']],
    ['App.hooks.ts', ['./App.hooks.ts', './App.hooks']],
    ['App.css', ['./App.css']],
  ])('may be written in these ways to find %s, and each finds it', (name, importPaths) => {
    expect(importPathsOf(name)).toEqual(importPaths)
    for (const importPath of importPaths) expect(resolveImport(importPath, names)).toEqual({ file: name })
  })

  it.each([
    ['./helper', 'helper'],
    ['./helpers.tsx', 'helpers.tsx'],
    ['./helpers.js', 'helpers.js'],
    ['./App.ts', 'App.ts'],
    ['./App.scss', 'App.scss'],
    ['./hidden-test', 'hidden-test'],
    ['.helpers', '.helpers'],
  ])('finds no file when none has the name: %s', (importPath, name) => {
    expect(resolveImport(importPath, names)).toEqual({ error: `There is no file named ${name}.` })
  })

  // The case must match, as on a disk that tells `App` from `app`. The error names the near miss.
  it.each([
    ['./app', 'app', 'App.tsx'],
    ['./app.tsx', 'app.tsx', 'App.tsx'],
    ['./APP.CSS', 'APP.CSS', 'App.css'],
    ['./Helpers', 'Helpers', 'helpers.ts'],
    ['./app.Hooks.ts', 'app.Hooks.ts', 'App.hooks.ts'],
  ])('finds no file when only the case differs, and names the file it nearly is: %s', (importPath, name, file) => {
    expect(resolveImport(importPath, names)).toEqual({
      error: `There is no file named ${name}. Did you mean ${file}?`,
    })
  })

  it.each([
    './components/Card',
    './components/helpers',
    './helpers/',
    './helpers.ts/index',
    './',
    '.',
    '/helpers',
    '/src/helpers.ts',
    '.\\helpers',
  ])('is refused when it names a folder, even one with a file\'s name: %s', (importPath) => {
    expect(resolveImport(importPath, names)).toEqual({
      error: `Imports from a folder are not allowed: ${importPath}`,
    })
  })

  it.each(['../helpers', '../helpers.ts', '..', '../', '../../src/helpers', './../helpers', './x/../helpers'])(
    'is refused when it goes up a folder, wherever that leads: %s',
    (importPath) => {
      expect(resolveImport(importPath, names)).toEqual({
        error: `Imports from outside the problem's files are not allowed: ${importPath}`,
      })
    },
  )
})
