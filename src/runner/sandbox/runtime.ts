/**
 * The sandbox runtime: everything the runner puts inside a Run's iframe.
 * Built into one script by the `sandbox-runtime` plugin in `vite.config.ts`
 * and inlined in the iframe's `srcdoc`. Nothing here may fetch.
 */
import { temporaryConsoleText } from '../../console/temporaryConsoleText'
import type { ConsoleLevel, RunError } from '../runner'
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

  try {
    new Function(script)()
  } catch (thrown) {
    send({ type: 'load error', error: runError(thrown) })
    return
  }
  send({ type: 'loaded' })
}

function runError(thrown: unknown): RunError {
  if (thrown instanceof Error) {
    // User code can set either to anything, and `String` throws on some values.
    return {
      name: temporaryConsoleText(thrown.name),
      message: temporaryConsoleText(thrown.message),
      frames: [],
    }
  }
  return { name: '', message: temporaryConsoleText(thrown), frames: [] }
}

window.addEventListener('message', onRequest)
