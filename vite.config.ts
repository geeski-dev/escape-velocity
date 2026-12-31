import { readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build, defineConfig, type Plugin } from 'vite'
import { TYPE_CHECK_OPTIONS } from './src/runner/typeCheck/typeCheckOptions.ts'

/** The sandbox runtimes: the module each is served as, and the file it is built from. */
const SANDBOX_RUNTIMES = new Map([
  ['virtual:sandbox-runtime', './src/runner/sandbox/plainRuntime.ts'],
  ['virtual:react-sandbox-runtime', './src/runner/sandbox/reactRuntime.ts'],
])

/**
 * Builds each sandbox runtime into one script and serves its text as a module, so
 * the runner can inline it in the sandbox's `srcdoc` and the sandbox fetches
 * nothing (DECISIONS.md D1, D20). The app and both Vitest projects get them from
 * this one step.
 */
function sandboxRuntimes(): Plugin {
  return {
    name: 'sandbox-runtime',
    resolveId: (id) => (SANDBOX_RUNTIMES.has(id) ? '\0' + id : undefined),
    async load(id) {
      const entry = id.startsWith('\0') ? SANDBOX_RUNTIMES.get(id.slice(1)) : undefined
      if (entry === undefined) return
      const built = await build({
        configFile: false,
        logLevel: 'warn',
        // React's development build, in a production build of the app too: React Testing Library
        // needs `act`, which no other build of React has (DECISIONS.md D20).
        define: { 'process.env.NODE_ENV': JSON.stringify('development') },
        build: {
          write: false,
          // Left readable: the script shows up in DevTools on every Run.
          minify: false,
          lib: {
            entry: fileURLToPath(new URL(entry, import.meta.url)),
            formats: ['iife'],
            name: 'SandboxRuntime',
          },
        },
      })
      const chunk = [built]
        .flat()
        .flatMap((result) => ('output' in result ? result.output : []))
        .find((file) => file.type === 'chunk')
      if (!chunk) throw new Error(`The build of ${entry} produced no script`)
      // Rebuild when any file that went into the runtime changes. An id that starts with
      // `\0` is a module the bundler made up (its CommonJS helpers), not a file to watch.
      for (const moduleId of chunk.moduleIds) {
        if (!moduleId.startsWith('\0')) this.addWatchFile(moduleId)
      }
      return `export default ${JSON.stringify(chunk.code)}`
    },
  }
}

/**
 * Serves the text of TypeScript's own library files as the module `virtual:type-libraries`: the
 * ones the type check options name, and every one those refer to. The type checker runs in the
 * page, where there is no disk to read them from (DECISIONS.md D18).
 */
function typeLibraries(): Plugin {
  const virtualId = 'virtual:type-libraries'
  const resolvedId = '\0' + virtualId
  const fileName = (library: string) => `lib.${library.toLowerCase()}.d.ts`
  return {
    name: 'type-libraries',
    resolveId: (id) => (id === virtualId ? resolvedId : undefined),
    async load(id) {
      if (id !== resolvedId) return
      const texts: Record<string, string> = {}
      const waiting = TYPE_CHECK_OPTIONS.lib.map(fileName)
      for (const name of waiting) {
        if (name in texts) continue
        const file = fileURLToPath(import.meta.resolve(`typescript/lib/${name}`))
        texts[name] = await readFile(file, 'utf8')
        const references = texts[name].matchAll(/^\/\/\/ <reference lib="(.+)" \/>/gm)
        waiting.push(...Array.from(references, ([, library]) => fileName(library)))
      }
      // An empty map, or Vite makes one that is four times the size of the text it is for.
      return { code: `export default ${JSON.stringify(texts)}`, map: { mappings: '' } }
    },
  }
}

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), sandboxRuntimes(), typeLibraries()],
  // The type checker's Worker is built on its own, without the plugins above.
  worker: { plugins: () => [typeLibraries()] },
  // Named up front so Vitest's browser project doesn't find them mid-run and reload the test page.
  optimizeDeps: {
    include: [
      'esbuild-wasm/esm/browser.js',
      '@jridgewell/trace-mapping',
      'react-router',
      // Only the type checker's Worker imports it.
      'typescript',
    ],
  },
})
