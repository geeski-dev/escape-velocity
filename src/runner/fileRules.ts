/** Which names a user's file may have. */

/** The hidden test's name in the build: where the build starts. */
export const HIDDEN_TEST_FILE = 'hidden-test.ts'

/** The fixed name a hidden test imports the test API by (`sandbox/testApiModule.d.ts`). */
export const TEST_API_MODULE = 'pad:test'

/**
 * The names kept for the build, in lower case. It doesn't use `hidden-test.tsx` yet: that is for
 * the hidden test of a `react-ts` problem.
 */
const RESERVED_NAMES = [HIDDEN_TEST_FILE, 'hidden-test.tsx', TEST_API_MODULE]

/** The names an import may find a file by: its own, and a script's without its extension. */
const importNames = (name: string) => [name, name.replace(/\.tsx?$/, '')]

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
    importNames(other.toLowerCase()).some((found) => importNames(lowerName).includes(found)),
  )
  if (clash !== undefined) return `"${name}" clashes with "${clash}": one import could mean either.`
  return null
}
