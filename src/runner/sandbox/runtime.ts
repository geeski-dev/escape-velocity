/**
 * The sandbox runtime: everything the runner puts inside a Run's iframe.
 * Built into one script by the `sandbox-runtime` plugin in `vite.config.ts`
 * and inlined in the iframe's `srcdoc`. Nothing here may fetch.
 */
import { consoleEntryText, loneError } from '../../console/consoleEntryText'
import { runError } from '../runError'
import type { ConsoleLevel } from '../runner'
import {
  TEST_API_PARAMETER,
  type RunRequest,
  type SandboxEvent,
  type SandboxMessage,
} from './protocol'
import { clock, expect, nameOfTestInProgress, registeredTests, runTests, test } from './testApi'

const CONSOLE_LEVELS: ConsoleLevel[] = ['log', 'info', 'warn', 'error', 'debug']

// Held before any user code runs, so reassigning `parent` can't cut the page off.
const page = window.parent

function onRequest(request: MessageEvent<RunRequest>) {
  if (request.source !== page) return
  window.removeEventListener('message', onRequest)
  const { runId, script, requires } = request.data

  const send = (event: SandboxEvent) => {
    const message: SandboxMessage = { runId, event }
    // The sandbox's origin is opaque, so no target origin can be named.
    page.postMessage(message, '*')
  }

  for (const level of CONSOLE_LEVELS) {
    console[level] = (...args: unknown[]) => {
      const alone = loneError(args)
      send({
        type: 'console',
        level,
        text: consoleEntryText(args),
        testName: nameOfTestInProgress(),
        error: alone && runError(alone),
      })
    }
  }

  // Added before any user code runs, so its own listeners can't come first and stop these.
  window.addEventListener('error', ({ error }) => {
    send({ type: 'uncaught', error: runError(error) })
  })
  window.addEventListener('unhandledrejection', ({ reason }) => {
    send({ type: 'uncaught', error: runError(reason) })
  })

  try {
    new Function(TEST_API_PARAMETER, script)({ test, expect, clock })
  } catch (thrown) {
    send({ type: 'load error', error: runError(thrown) })
    return
  }
  send({ type: 'loaded' })
  send({ type: 'plan', tests: registeredTests() })
  void runTests(requires, send).then(() => send({ type: 'tests done' }))
}

window.addEventListener('message', onRequest)
