import { fileURLToPath } from 'node:url'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { build, defineConfig, type Plugin } from 'vite'

const sandboxRuntimeEntry = fileURLToPath(
  new URL('./src/runner/sandbox/runtime.ts', import.meta.url),
)

/**
 * Builds the sandbox runtime into one script and serves its text as the module
 * `virtual:sandbox-runtime`, so the runner can inline it in the sandbox's
 * `srcdoc` and the sandbox fetches nothing (DECISIONS.md D1). The app and both
 * Vitest projects get it from this one step.
 */
function sandboxRuntime(): Plugin {
  const virtualId = 'virtual:sandbox-runtime'
  const resolvedId = '\0' + virtualId
  return {
    name: 'sandbox-runtime',
    resolveId: (id) => (id === virtualId ? resolvedId : undefined),
    async load(id) {
      if (id !== resolvedId) return
      const built = await build({
        configFile: false,
        logLevel: 'warn',
        build: {
          write: false,
          // Left readable: the script shows up in DevTools on every Run.
          minify: false,
          lib: { entry: sandboxRuntimeEntry, formats: ['iife'], name: 'SandboxRuntime' },
        },
      })
      const chunk = [built]
        .flat()
        .flatMap((result) => ('output' in result ? result.output : []))
        .find((file) => file.type === 'chunk')
      if (!chunk) throw new Error('The sandbox runtime build produced no script')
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
  plugins: [react(), tailwindcss(), sandboxRuntime()],
  // Named up front so Vitest's browser project doesn't find them mid-run and reload the test page.
  optimizeDeps: {
    include: ['esbuild-wasm/esm/browser.js', '@jridgewell/trace-mapping', 'react-router'],
  },
})
