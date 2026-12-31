import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build, defineConfig, type Plugin } from 'vite'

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

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), sandboxRuntimes()],
  // Named up front so Vitest's browser project doesn't find them mid-run and reload the test page.
  optimizeDeps: {
    include: ['esbuild-wasm/esm/browser.js', '@jridgewell/trace-mapping', 'react-router'],
  },
})
