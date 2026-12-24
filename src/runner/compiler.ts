// The package's `browser` entry is CommonJS, so the ESM build is named outright
// (docs/runner-spike-notes.md, "What broke along the way", item 1).
import * as esbuild from 'esbuild-wasm/esm/browser.js'
import {
  exportedNames,
  importedNames,
  isPackageImport,
  isURLImport,
  packageName,
} from './importsAndExports'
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
    // Before the bundle, which would build a file esbuild reads as CommonJS without a word.
    const missingExports = await missingExportErrors(input)
    if (missingExports.length > 0) return { errors: missingExports }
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
      plugins: [inMemoryFiles(input, HIDDEN_TEST_FILE), importRule(input.allowedImports)],
    })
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

function compileError({ text, location }: esbuild.Message): CompileError {
  if (!location) return { file: USER_FILE, position: null, text, missingExport: false }
  return {
    file: withoutNamespace(location.file),
    position: { line: location.line, column: columnInCharacters(location) },
    text,
    missingExport: false,
  }
}

/**
 * The missing-export rule: an error for each name the hidden test imports that
 * the user's file doesn't export, in the order the hidden test first reads them.
 * It is the runner's own error, with no place: the import is in the hidden test,
 * which the user never sees.
 */
async function missingExportErrors(input: CompileInput): Promise<CompileError[]> {
  const imported = importedNames(await withoutTypes(input.hiddenTestSource), USER_FILE_IMPORT)
  if (imported.length === 0) return []
  const exported = await userFileExports(input)
  return imported
    .filter((name) => !exported.includes(name))
    .map((name) => ({
      file: USER_FILE,
      position: null,
      text: name === 'default' ? 'No default export.' : `No export named ${name}.`,
      missingExport: true,
    }))
}

/**
 * The newest syntax acorn is given. esbuild lowers what is newer, and acorn
 * 8.19.2 can't read some of that: a decorator, or an `accessor` field.
 */
const TARGET_ACORN_READS = 'es2022'

/**
 * The hidden test as JavaScript that acorn can read. esbuild also drops an
 * import whose names are never read, as it does in the bundle, so neither
 * treats one as imported.
 */
async function withoutTypes(hiddenTestSource: string): Promise<string> {
  const { code } = await esbuild.transform(hiddenTestSource, {
    loader: 'ts',
    target: TARGET_ACORN_READS,
    sourcefile: HIDDEN_TEST_FILE,
    logLevel: 'silent',
  })
  return code
}

/**
 * The names the user's file exports, from esbuild's metafile. It is built alone,
 * in the esm format, so the metafile lists its own exports. A failure throws, as
 * the bundle's would.
 */
async function userFileExports(input: CompileInput): Promise<string[]> {
  const { metafile } = await esbuild.build({
    entryPoints: [USER_FILE],
    bundle: true,
    write: false,
    format: 'esm',
    logLevel: 'silent',
    metafile: true,
    plugins: [inMemoryFiles(input, USER_FILE), importRule(input.allowedImports)],
  })
  const output = Object.values(metafile.outputs).find(
    ({ entryPoint }) => entryPoint === USER_FILE_SOURCE,
  )!
  return exportedNames(metafile.inputs[USER_FILE_SOURCE].format, output.exports)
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
 * Serves the build's files from memory, starting at `entryPoint`: the page has
 * no file system. It finds the user's file and the test API for the hidden test alone. It finds nothing
 * for the user's file, and leaves the rejecting to what comes next: `importRule`
 * rejects the test API, and esbuild a path to a file.
 */
function inMemoryFiles(
  { code, hiddenTestSource }: CompileInput,
  entryPoint: string,
): esbuild.Plugin {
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
        if (kind === 'entry-point') return inMemory(entryPoint)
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
        const text = `This problem does not provide the package ${importedPackage}.`
        return { errors: [{ text }] }
      })
    },
  }
}
