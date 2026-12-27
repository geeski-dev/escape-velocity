import { describe, expect, it } from 'vitest'
import { fileNameError } from './fileRules'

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
  it.each(['hidden-test.ts', 'hidden-test.tsx', 'Hidden-Test.ts', 'pad:test'])(
    'is refused: %s',
    (name) => {
      expect(fileNameError(name)).toBe(`"${name}" is a reserved name.`)
    },
  )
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
