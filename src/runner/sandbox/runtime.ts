/**
 * The sandbox runtime: everything the runner puts inside a Run's iframe.
 * Built into one script by the `sandbox-runtime` plugin in `vite.config.ts`
 * and inlined in the iframe's `srcdoc`. Nothing here may fetch.
 */
import { temporaryConsoleText } from '../../console/temporaryConsoleText'
import type { ConsoleLevel } from '../runner'
import type { RunRequest, SandboxEvent, SandboxMessage } from './protocol'

const CONSOLE_LEVELS: ConsoleLevel[] = ['log', 'info', 'warn', 'error', 'debug']

// Held before any user code runs, so reassigning `parent` can't cut the page off.
const page = window.parent

function onRequest(request: MessageEvent<RunRequest>) {
  if (request.source !== page) return
  window.removeEventListener('message', onRequest)
  const { runId, script } = request.data

  const send = (event: SandboxEvent) => {
    const message: SandboxMessage = { runId, event }
    // The sandbox's origin is opaque, so no target origin can be named.
    page.postMessage(message, '*')
  }

  for (const level of CONSOLE_LEVELS) {
    console[level] = (...values: unknown[]) => {
      send({ type: 'console', level, text: values.map(temporaryConsoleText).join(' ') })
    }
  }

  // An error thrown here becomes the "load error" event in ticket 03.
  new Function(script)()
  send({ type: 'loaded' })
}

window.addEventListener('message', onRequest)
