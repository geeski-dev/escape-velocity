// The package's `browser` entry is CommonJS, so the ESM build is named outright
// (docs/runner-spike-notes.md, "What broke along the way", item 1).
import * as esbuild from 'esbuild-wasm/esm/browser.js'
import { isPackageImport, isURLImport, missingExportName, packageName } from './importsAndExports'
import type { CompileError, RunInput } from './runner'
import {
  BUILD_NAMESPACE,
  SCRIPT_URL,
  TEST_API_PARAMETER,
  USER_FILE,
  USER_FILE_SOURCE,
} from './sandbox/protocol'

let started: Promise<void> | undefined

/**
 * Loads esbuild-wasm. A page can start it once, so every call shares the first
 * start, whichever URL it was given. A failed start stays failed until reload.
 */
export function startCompiler(wasmURL: string): Promise<void> {
  started ??= esbuild.initialize({ wasmURL })
  return started
}

/** The hidden test: where the build starts. */
const HIDDEN_TEST_FILE = 'hidden-test.ts'

/** The path the hidden test imports the user's file by. */
const USER_FILE_IMPORT = './solution'

/** The fixed name a hidden test imports the test API by (`sandbox/testApiModule.d.ts`). */
const TEST_API_MODULE = 'pad:test'

/** The part of a Run's input that the compiler needs. */
export type CompileInput = Pick<RunInput, 'code' | 'hiddenTestSource' | 'allowedImports'>

/**
 * The compiled script and its source map, as JSON. The map leads from a place
 * in the script back to the file it came from (`pad:solution.ts` for the user's).
 */
export type Compiled = { script: string; sourceMap: string } | { errors: CompileError[] }

/**
 * Compiles the user's code and the hidden test to one script the sandbox can
 * evaluate, or reports why it can't be.
 */
export async function compile(input: CompileInput): Promise<Compiled> {
  try {
    const result = await esbuild.build({
      entryPoints: [HIDDEN_TEST_FILE],
      bundle: true,
      write: false,
      format: 'iife',
      // esbuild's own log would print the hidden test's lines to DevTools.
      logLevel: 'silent',
      // A source map, so the page can map a stack frame's place in the script back to the
      // user's file. It needs an output file to belong to, named as the sandbox names the script.
      // "external" adds no comment pointing to the map, so DevTools never shows the hidden test.
      outfile: SCRIPT_URL,
      sourcemap: 'external',
      sourcesContent: false,
      // In this order: the import rule sees only what is not one of the build's own files.
      plugins: [inMemoryFiles(input), importRule(input.allowedImports)],
    })
    // A user's file with no exports at all still builds: esbuild only warns.
    const missingExports = result.warnings.flatMap((warning) => missingExportError(warning) ?? [])
    if (missingExports.length > 0) return { errors: missingExports }
    const output = (extension: string) =>
      result.outputFiles.find(({ path }) => path.endsWith(`${SCRIPT_URL}${extension}`))!.text
    return { script: output(''), sourceMap: output('.map') }
  } catch (error) {
    if (!isBuildFailure(error)) throw error
    return { errors: error.errors.map(compileError) }
  }
}

function isBuildFailure(error: unknown): error is esbuild.BuildFailure {
  return error instanceof Error && Array.isArray((error as Partial<esbuild.BuildFailure>).errors)
}

function compileError(message: esbuild.Message): CompileError {
  const { text, location } = message
  const missingExport = missingExportError(message)
  if (missingExport) return missingExport
  if (!location) return { file: USER_FILE, position: null, text }
  return {
    file: withoutNamespace(location.file),
    position: { line: location.line, column: columnInCharacters(location) },
    text,
  }
}

/**
 * The runner's own error for a broken contract, when that is what esbuild's
 * message reports: the hidden test imports a name the user's file doesn't
 * export. esbuild's position and text point into the hidden test, so neither
 * is shown.
 */
function missingExportError({ text }: esbuild.Message): CompileError | undefined {
  const name = missingExportName(text, USER_FILE_SOURCE)
  if (name === undefined) return undefined
  return { file: USER_FILE, position: null, text: `No export named \`${name}\`.` }
}

/** esbuild names a file in a namespace `namespace:path`. */
function withoutNamespace(file: string): string {
  const prefix = `${BUILD_NAMESPACE}:`
  return file.startsWith(prefix) ? file.slice(prefix.length) : file
}

/**
 * esbuild counts a column in UTF-8 bytes from 0. An editor counts it in UTF-16
 * code units from 1, which is what the user is shown.
 */
function columnInCharacters({ lineText, column }: esbuild.Location): number {
  const bytesBefore = new TextEncoder().encode(lineText).subarray(0, column)
  return new TextDecoder().decode(bytesBefore).length + 1
}

/**
 * Serves the build's files from memory: the page has no file system. It finds
 * the user's file and the test API for the hidden test alone. It finds nothing
 * for the user's file, and leaves the rejecting to what comes next: `importRule`
 * rejects the test API, and esbuild a path to a file.
 */
function inMemoryFiles({ code, hiddenTestSource }: CompileInput): esbuild.Plugin {
  const files: Record<string, string> = {
    [USER_FILE]: code,
    [HIDDEN_TEST_FILE]: hiddenTestSource,
    // The test API is already in the sandbox, which hands it to the script.
    [TEST_API_MODULE]: `module.exports = ${TEST_API_PARAMETER}`,
  }
  const inMemory = (file: string) => ({ path: file, namespace: BUILD_NAMESPACE })

  return {
    name: 'in-memory-files',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path, importer, kind }) => {
        if (kind === 'entry-point') return inMemory(HIDDEN_TEST_FILE)
        if (importer !== HIDDEN_TEST_FILE) return undefined
        if (path === USER_FILE_IMPORT) return inMemory(USER_FILE)
        if (path === TEST_API_MODULE) return inMemory(TEST_API_MODULE)
        return undefined
      })
      build.onLoad({ filter: /.*/, namespace: BUILD_NAMESPACE }, ({ path }) => ({
        contents: files[path],
        loader: 'ts',
      }))
    },
  }
}

/**
 * The import rule: an import of a package that is not on the problem's allowed
 * list is a compile error that names the package.
 */
function importRule(allowedImports: string[]): esbuild.Plugin {
  return {
    name: 'import-rule',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path }) => {
        // Before the package check: `//…` would pass it as a file path, and `https://…` would
        // be named as the package `https:`.
        if (isURLImport(path)) return { errors: [{ text: `Imports from a URL are not allowed: ${path}` }] }
        // What the rule lets through is left to esbuild, which reports that it can't find it:
        // the build has no other files, and nothing provides a problem's packages yet.
        if (!isPackageImport(path)) return undefined
        const importedPackage = packageName(path)
        if (allowedImports.includes(importedPackage)) return undefined
        const text = `This problem does not provide the package \`${importedPackage}\`.`
        return { errors: [{ text }] }
      })
    },
  }
}
