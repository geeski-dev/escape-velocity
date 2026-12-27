/** Turns one of esbuild's messages into a compile error as the user is shown it. No I/O. */
import type { CompileError } from './runner'
import { BUILD_NAMESPACE, buildName } from './sandbox/protocol'

/** As much of an esbuild message as a compile error is made from. */
export interface BuildMessage {
  text: string
  location: { file: string; line: number; column: number; lineText: string } | null
}

/**
 * The compile error for a message of a build that failed. `files` is the names of the
 * build's files, as the user knows them.
 */
export function compileError(
  { text: esbuildText, location }: BuildMessage,
  files: readonly string[],
): CompileError {
  // esbuild's own texts name a file as it names it: `"pad:helpers.ts"`.
  const text = files.reduce((shown, file) => shown.replaceAll(buildName(file), file), esbuildText)
  if (!location) return { file: null, position: null, text, missingExport: false }
  return {
    file: withoutNamespace(location.file),
    position: { line: location.line, column: columnInCharacters(location) },
    text,
    missingExport: false,
  }
}

/** A file of the build as the user knows it: `pad:solution.ts` is `solution.ts`. */
function withoutNamespace(file: string): string {
  const prefix = `${BUILD_NAMESPACE}:`
  return file.startsWith(prefix) ? file.slice(prefix.length) : file
}

/**
 * esbuild counts a column in UTF-8 bytes from 0. An editor counts it in UTF-16
 * code units from 1, which is what the user is shown.
 */
function columnInCharacters({ lineText, column }: { lineText: string; column: number }): number {
  const bytesBefore = new TextEncoder().encode(lineText).subarray(0, column)
  return new TextDecoder().decode(bytesBefore).length + 1
}
