import esbuildWasmURL from 'esbuild-wasm/esbuild.wasm?url'
import sandboxRuntimeSource from 'virtual:sandbox-runtime'
import { compile, startCompiler } from './compiler'
import type { RunRequest, SandboxMessage } from './sandbox/protocol'
import { sandboxDocument } from './sandbox/sandboxDocument'

/** What "prepare" reports once the compiler has stopped preparing. */
export type PrepareResult = { status: 'ready' } | { status: 'failed'; error: string }

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error' | 'debug'

/** What a Run emits, in order: "started", then "console" and "loaded" as they happen. */
export type RunEvent =
  | { type: 'started' }
  | { type: 'console'; level: ConsoleLevel; text: string }
  | { type: 'loaded' }

export type RunListener = (event: RunEvent) => void

export interface RunInput {
  /** The user's code, compiled as `solution.ts`. */
  code: string
}

export interface RunHandle {
  /** Removes the Run's sandbox. Its listener hears nothing from then on. */
  discard(): void
}

export interface Runner {
  prepare(): Promise<PrepareResult>
  run(input: RunInput, listener: RunListener): RunHandle
}

export interface RunnerOptions {
  /** Where to fetch the compiler from. Defaults to the copy bundled with the app. */
  wasmURL?: string
}

/**
 * esbuild-wasm starts once per page, so a page should create one runner.
 */
export function createRunner({ wasmURL = esbuildWasmURL }: RunnerOptions = {}): Runner {
  let discardCurrentRun = () => {}

  return {
    prepare: () =>
      startCompiler(wasmURL).then(
        () => ({ status: 'ready' }),
        (error: unknown) => ({
          status: 'failed',
          error: error instanceof Error ? error.message : String(error),
        }),
      ),

    run({ code }, listener) {
      discardCurrentRun()
      let discarded = false
      let removeSandbox = () => {}
      const discard = () => {
        discarded = true
        removeSandbox()
      }
      discardCurrentRun = discard

      // A failure here becomes the "compile error" event in ticket 03.
      void startCompiler(wasmURL)
        .then(() => compile(code))
        .then((script) => {
          if (discarded) return
          removeSandbox = startSandbox(script, listener)
          // After the line above, so a listener that discards on "started" removes this sandbox.
          listener({ type: 'started' })
        })

      return { discard }
    },
  }
}

const SANDBOX_DOCUMENT = sandboxDocument(sandboxRuntimeSource)

/**
 * Evaluates a compiled script in a fresh sandbox and passes on what it reports.
 * Returns the function that removes the sandbox and silences it.
 */
function startSandbox(script: string, listener: RunListener): () => void {
  const runId = crypto.randomUUID()
  const iframe = document.createElement('iframe')
  // Scripts only. Without `allow-same-origin` the sandbox gets an opaque origin,
  // so it can't reach the page's document or storage.
  iframe.setAttribute('sandbox', 'allow-scripts')
  iframe.style.display = 'none'
  iframe.srcdoc = SANDBOX_DOCUMENT

  const onMessage = (message: MessageEvent<unknown>) => {
    if (message.source !== iframe.contentWindow) return
    const data = message.data as Partial<SandboxMessage> | null
    if (data?.runId !== runId || !data.event) return
    listener(data.event)
  }
  window.addEventListener('message', onMessage)

  // Once only: if user code navigates the sandbox, the script must not follow it.
  iframe.addEventListener(
    'load',
    () => {
      const request: RunRequest = { runId, script }
      // The sandbox's origin is opaque, so no target origin can be named.
      iframe.contentWindow?.postMessage(request, '*')
    },
    { once: true },
  )

  document.body.append(iframe)

  return () => {
    window.removeEventListener('message', onMessage)
    iframe.remove()
  }
}
