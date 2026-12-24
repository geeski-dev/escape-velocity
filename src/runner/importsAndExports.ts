/**
 * Reads import paths and esbuild's messages for the compiler's two rules: the
 * import rule and the missing-export rule. No I/O.
 */

/**
 * Whether an import names a URL: with no scheme (`//…`), with any scheme and
 * `//` (`https://…`), or with a web scheme and no slashes (`https:…`, `data:…`).
 */
export function isURLImport(importPath: string): boolean {
  // A scheme is a letter, then letters, digits, `+`, `-` or `.` (RFC 3986, section 3.1).
  // `pad:test` and `node:fs` have a scheme's shape but no `//`, and stay packages.
  return /^([a-z][a-z\d+.-]*:)?\/\//i.test(importPath) || /^(https?|data):/i.test(importPath)
}

/** Whether an import names a package, not a file by its relative or absolute path. */
export function isPackageImport(importPath: string): boolean {
  return !importPath.startsWith('.') && !importPath.startsWith('/')
}

/** The package an import path belongs to: `lodash/fp` is in `lodash`, `@scope/name/x` in `@scope/name`. */
export function packageName(importPath: string): string {
  const parts = importPath.split('/')
  return parts.slice(0, importPath.startsWith('@') ? 2 : 1).join('/')
}

/**
 * The name an esbuild message says a file doesn't export, or undefined when the
 * message says anything else. The file is given as esbuild names it, with its
 * namespace: `pad:solution.ts`.
 *
 * The two wordings are esbuild 0.28.2's. The name sits between their two parts.
 */
export function missingExportName(text: string, file: string): string | undefined {
  const wordings = [
    // An error, when the file exports other names.
    { before: `No matching export in "${file}" for import "`, after: '"' },
    // A warning, when the file exports nothing or is empty.
    {
      before: 'Import "',
      after: `" will always be undefined because the file "${file}" has no exports`,
    },
  ]
  for (const { before, after } of wordings) {
    if (text.startsWith(before) && text.endsWith(after)) {
      return text.slice(before.length, text.length - after.length)
    }
  }
  return undefined
}
