/** Which names a user's file may have, and what a relative import may name. */
import type { Stack } from './runner'

/**
 * The hidden test's name in the build: where the build starts. A `react-ts` problem's may hold
 * JSX, and its name says so.
 */
export const hiddenTestFile = (stack: Stack) =>
  stack === 'react-ts' ? 'hidden-test.tsx' : 'hidden-test.ts'

/**
 * The hidden type test's name among the files the type checker reads. As with the hidden test, a
 * `react-ts` problem's may hold JSX.
 */
export const hiddenTypeTestFile = (stack: Stack) =>
  stack === 'react-ts' ? 'hidden-type-test.tsx' : 'hidden-type-test.ts'

/** The fixed name a hidden test imports the test API by (`sandbox/testApiModule.d.ts`). */
export const TEST_API_MODULE = 'pad:test'

/**
 * The names kept for the build and the type checker, in lower case, whichever stack the problem is
 * written in.
 */
const RESERVED_NAMES = [
  hiddenTestFile('ts'),
  hiddenTestFile('react-ts'),
  hiddenTypeTestFile('ts'),
  hiddenTypeTestFile('react-ts'),
  TEST_API_MODULE,
]

/** Whether a file with this name holds code, and not styles. */
export const isScript = (name: string) => /\.tsx?$/.test(name)

/** The names an import may find a file by: its own, and a script's without its extension. */
const foundAs = (name: string) => [name, name.replace(/\.tsx?$/, '')]

/**
 * Why a problem can't have a file with this name beside the `others`, or null if
 * it can. Names are compared ignoring case.
 */
export function fileNameError(name: string, others: readonly string[] = []): string | null {
  const lowerName = name.toLowerCase()
  if (RESERVED_NAMES.includes(lowerName)) return `"${name}" is a reserved name.`
  if (/[/\\]/.test(name)) return `"${name}" is in a folder: files are flat.`
  // As TypeScript tells one: `App.d.ts`, and also `App.d.css.ts`, the types of `App.css`.
  if (/\.d\.(.*\.)?ts$/.test(lowerName)) {
    return `"${name}" is a declaration file, which has types but no code.`
  }
  // A name has something before its first dot that is not a space: `..ts` and ` .ts` have not.
  if (/^\s*\./.test(name) || !/\.(ts|tsx|css)$/.test(name)) {
    return `"${name}" is not a name ending in .ts, .tsx or .css.`
  }

  const same = others.find((other) => other.toLowerCase() === lowerName)
  if (same !== undefined) return `"${name}" is the same name as "${same}".`

  const clash = others.find((other) =>
    foundAs(other.toLowerCase()).some((found) => foundAs(lowerName).includes(found)),
  )
  if (clash !== undefined) return `"${name}" clashes with "${clash}": one import could mean either.`
  return null
}

/** The paths an import may find this file by, as written: `./App.tsx` and `./App`. */
export function importPathsOf(name: string): string[] {
  return [...new Set(foundAs(name))].map((found) => `./${found}`)
}

/** What an import that names a file finds among the user's files: the file, or why it finds none. */
export type ResolvedImport = { file: string } | { error: string }

/**
 * The file among `names` that an import of a file means. `importPath` is the import as written:
 * `./Name` or `./Name.ext`. The name's case must match, as on a disk that tells `App` from `app`.
 * When only the case differs, the error names the file it nearly is.
 */
export function resolveImport(importPath: string, names: readonly string[]): ResolvedImport {
  if (importPath.split(/[/\\]/).includes('..')) {
    return { error: `Imports from outside the problem's files are not allowed: ${importPath}` }
  }
  const name = importPath.replace(/^\.\//, '')
  // `.` and `./` are the folder the files are in.
  if (name === '' || name === '.' || /[/\\]/.test(name)) {
    return { error: `Imports from a folder are not allowed: ${importPath}` }
  }
  const file = names.find((candidate) => foundAs(candidate).includes(name))
  if (file !== undefined) return { file }
  const lowerName = name.toLowerCase()
  const nearly = names.find((candidate) => foundAs(candidate.toLowerCase()).includes(lowerName))
  const hint = nearly === undefined ? '' : ` Did you mean ${nearly}?`
  return { error: `There is no file named ${name}.${hint}` }
}
