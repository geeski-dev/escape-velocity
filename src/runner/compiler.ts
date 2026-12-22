// The package's `browser` entry is CommonJS, so the ESM build is named outright
// (docs/runner-spike-notes.md, "What broke along the way", item 1).
import * as esbuild from 'esbuild-wasm/esm/browser.js'
import type { CompileError } from './runner'
import { TEST_API_PARAMETER } from './sandbox/protocol'

let started: Promise<void> | undefined

/**
 * Loads esbuild-wasm. A page can start it once, so every call shares the first
 * start, whichever URL it was given. A failed start stays failed until reload.
 */
export function startCompiler(wasmURL: string): Promise<void> {
  started ??= esbuild.initialize({ wasmURL })
  return started
}

/** The user's file, under the name every message shows for it. */
const USER_FILE = 'solution.ts'

/** The hidden test: where the build starts. It imports the user's file as `./solution`. */
const HIDDEN_TEST_FILE = 'hidden-test.ts'

/** The fixed name a hidden test imports the test API by (`sandbox/testApiModule.d.ts`). */
const TEST_API_MODULE = 'pad:test'

/** The esbuild namespace the build's files live in. */
const NAMESPACE = 'pad'

export type Compiled = { script: string } | { errors: CompileError[] }

/**
 * Compiles the user's code and the hidden test to one script the sandbox can
 * evaluate, or reports why it can't be.
 */
export async function compile(code: string, hiddenTestSource: string): Promise<Compiled> {
  try {
    const result = await esbuild.build({
      entryPoints: [HIDDEN_TEST_FILE],
      bundle: true,
      write: false,
      format: 'iife',
      plugins: [
        inMemoryFiles({
          [USER_FILE]: code,
          [HIDDEN_TEST_FILE]: hiddenTestSource,
          // The test API is already in the sandbox, which hands it to the script.
          [TEST_API_MODULE]: `module.exports = ${TEST_API_PARAMETER}`,
        }),
      ],
    })
    return { script: result.outputFiles[0].text }
  } catch (error) {
    if (!isBuildFailure(error)) throw error
    return { errors: error.errors.map(compileError) }
  }
}

function isBuildFailure(error: unknown): error is esbuild.BuildFailure {
  return error instanceof Error && Array.isArray((error as Partial<esbuild.BuildFailure>).errors)
}

function compileError({ text, location }: esbuild.Message): CompileError {
  if (!location) return { file: USER_FILE, position: null, text }
  return {
    file: withoutNamespace(location.file),
    position: { line: location.line, column: columnInCharacters(location) },
    text,
  }
}

/** esbuild names a file in a namespace `namespace:path`. */
function withoutNamespace(file: string): string {
  const prefix = `${NAMESPACE}:`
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

/** Serves the build's files from memory: the page has no file system. */
function inMemoryFiles(files: Record<string, string>): esbuild.Plugin {
  return {
    name: 'in-memory-files',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path }) => {
        // A sibling file is imported as `./solution`, with no extension.
        const name = path.replace(/^\.\//, '')
        const file = [name, `${name}.ts`].find((candidate) => Object.hasOwn(files, candidate))
        return file ? { path: file, namespace: NAMESPACE } : undefined
      })
      build.onLoad({ filter: /.*/, namespace: NAMESPACE }, ({ path }) => ({
        contents: files[path],
        loader: 'ts',
      }))
    },
  }
}
