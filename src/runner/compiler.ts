// The package's `browser` entry is CommonJS, so the ESM build is named outright
// (docs/runner-spike-notes.md, "What broke along the way", item 1).
import * as esbuild from 'esbuild-wasm/esm/browser.js'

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

/** Compiles the user's code to one script the sandbox can evaluate. */
export async function compile(code: string): Promise<string> {
  const result = await esbuild.build({
    entryPoints: [USER_FILE],
    bundle: true,
    write: false,
    format: 'iife',
    plugins: [inMemoryFiles({ [USER_FILE]: code })],
  })
  return result.outputFiles[0].text
}

/** Serves the build's files from memory: the page has no file system. */
function inMemoryFiles(files: Record<string, string>): esbuild.Plugin {
  const namespace = 'pad'
  return {
    name: 'in-memory-files',
    setup(build) {
      build.onResolve({ filter: /.*/ }, ({ path }) =>
        path in files ? { path, namespace } : undefined,
      )
      build.onLoad({ filter: /.*/, namespace }, ({ path }) => ({
        contents: files[path],
        loader: 'ts',
      }))
    },
  }
}
