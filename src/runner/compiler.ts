// The package's `browser` entry is CommonJS, so the ESM build is named outright
// (docs/runner-spike-notes.md, "What broke along the way", item 1).
import * as esbuild from 'esbuild-wasm/esm/browser.js'
import { compileError } from './compileError'
import { HIDDEN_TEST_FILE, importPathsOf, resolveImport, TEST_API_MODULE } from './fileRules'
import {
  exportedNames,
  importedNames,
  isPackageImport,
  namesExportedBy,
  isURLImport,
  packageName,
} from './importsAndExports'
import type { CompileError, FileTexts, RunInput } from './runner'
import { BUILD_NAMESPACE, buildName, SCRIPT_URL, TEST_API_PARAMETER } from './sandbox/protocol'

let started: Promise<void> | undefined

/**
 * Loads esbuild-wasm. A page can start it once, so every call shares the first
 * start, whichever URL it was given. A failed start stays failed until reload.
 */
export function startCompiler(wasmURL: string): Promise<void> {
  started ??= esbuild.initialize({ wasmURL })
  return started
}

/** The part of a Run's input that the compiler needs. */
export type CompileInput = Pick<RunInput, 'files' | 'hiddenTestSource' | 'allowedImports'>

/**
 * The compiled script and its source map, as JSON. The map leads from a place
 * in the script back to the file it came from (`pad:solution.ts` for a user's
 * file of that name).
 */
export type Compiled = { script: string; sourceMap: string } | { errors: CompileError[] }

/**
 * Compiles the user's files and the hidden test to one script the sandbox can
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
      plugins: [buildFiles(input)],
    })
    const output = (extension: string) =>
      result.outputFiles.find(({ path }) => path.endsWith(`${SCRIPT_URL}${extension}`))!.text
    return { script: output(''), sourceMap: output('.map') }
  } catch (error) {
    if (!isBuildFailure(error)) throw error
    const files = [...Object.keys(input.files), HIDDEN_TEST_FILE]
    return { errors: error.errors.map((message) => compileError(message, files)) }
  }
}

function isBuildFailure(error: unknown): error is esbuild.BuildFailure {
  return error instanceof Error && Array.isArray((error as Partial<esbuild.BuildFailure>).errors)
}

/**
 * The missing-export rule: an error for each name the hidden test imports from a
 * user's file that the file doesn't export. They come file by file, and within a
 * file in the order the hidden test first reads the names. Each is the runner's own
 * error, against the file and with no place in it: the import is in the hidden test,
 * which the user never sees.
 */
async function missingExportErrors(input: CompileInput): Promise<CompileError[]> {
  const hiddenTest = await withoutTypes(input.hiddenTestSource)
  const imported = Object.keys(input.files)
    .map((file) => ({ file, names: importedNames(hiddenTest, importPathsOf(file)) }))
    .filter(({ names }) => names.length > 0)
  if (imported.length === 0) return []
  const exports = await exportsOf(input, imported.map(({ file }) => file))
  return imported.flatMap(({ file, names }) => {
    const { listed, exported } = exports[file]
    return names
      .filter((name) => !exported.includes(name))
      .map((name) => {
        const lacks = name === 'default' ? 'No default export' : `No export named ${name}`
        // Listed and not exported: the file names it in a re-export that finds nothing.
        const why = listed.includes(name)
          ? ': it is re-exported from a file that does not export it.'
          : '.'
        return { file, position: null, text: lacks + why, missingExport: true }
      })
  })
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

/** What a user's file exports: the names esbuild lists, and those of them it really exports. */
interface FileExports {
  listed: string[]
  exported: string[]
}

/**
 * The exports of each of these user's files. Each is an entry point of one build in the
 * esm format, without the hidden test, so esbuild's metafile and the code it writes
 * hold the file's own exports. The build holds whatever user's files they import, so a
 * name one re-exports from another counts, if the other exports it. A failure throws, as
 * the bundle's would.
 */
async function exportsOf(input: CompileInput, files: string[]): Promise<Record<string, FileExports>> {
  const { metafile, outputFiles } = await esbuild.build({
    entryPoints: files,
    bundle: true,
    write: false,
    // Nothing is written. Several entry points need somewhere to be told apart.
    outdir: 'exports',
    format: 'esm',
    logLevel: 'silent',
    metafile: true,
    plugins: [buildFiles(input)],
  })
  const outputs = Object.entries(metafile.outputs)
  return Object.fromEntries(
    files.map((file) => {
      const source = buildName(file)
      const [outputPath, output] = outputs.find(([, { entryPoint }]) => entryPoint === source)!
      const { text } = outputFiles.find(({ path }) => path.endsWith(`/${outputPath}`))!
      const listed = exportedNames(metafile.inputs[source].format, output.exports)
      // Only what is listed: a file esbuild reads as CommonJS lists none, whatever its code exports.
      const exported = namesExportedBy(text).filter((name) => listed.includes(name))
      return [file, { listed, exported }]
    }),
  )
}

/**
 * Answers every import of the build and serves its files from memory: the page has no
 * file system. One plugin, so the order of the checks is in one place:
 *
 * 1. The hidden test alone finds the test API.
 * 2. An import of a URL is refused.
 * 3. The import rule: a package that is not on the problem's allowed list is a compile
 *    error that names the package. That refuses the test API for a user's file.
 * 4. Anything else names a file, and finds a user's file by the file rules, from a
 *    user's file and from the hidden test alike.
 */
function buildFiles({ files, hiddenTestSource, allowedImports }: CompileInput): esbuild.Plugin {
  const contents: FileTexts = {
    ...files,
    [HIDDEN_TEST_FILE]: hiddenTestSource,
    // The test API is already in the sandbox, which hands it to the script.
    [TEST_API_MODULE]: `module.exports = ${TEST_API_PARAMETER}`,
  }
  const names = Object.keys(files)
  const inMemory = (file: string) => ({ path: file, namespace: BUILD_NAMESPACE })
  const refused = (text: string) => ({ errors: [{ text }] })

  return {
    name: 'build-files',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path, importer, kind }) => {
        if (kind === 'entry-point') return inMemory(path)
        if (path === TEST_API_MODULE && importer === HIDDEN_TEST_FILE) return inMemory(path)
        // Before the package check: `//…` would pass it as a file path, and `https://…` would
        // be named as the package `https:`.
        if (isURLImport(path)) return refused(`Imports from a URL are not allowed: ${path}`)
        if (isPackageImport(path)) {
          const importedPackage = packageName(path)
          // Left to esbuild, which reports that it can't find it: nothing provides a problem's
          // packages yet.
          if (allowedImports.includes(importedPackage)) return undefined
          return refused(`This problem does not provide the package ${importedPackage}.`)
        }
        const found = resolveImport(path, names)
        return 'file' in found ? inMemory(found.file) : refused(found.error)
      })
      build.onLoad({ filter: /.*/, namespace: BUILD_NAMESPACE }, ({ path }) => ({
        contents: contents[path],
        loader: 'ts',
      }))
    },
  }
}
