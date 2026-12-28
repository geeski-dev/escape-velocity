/**
 * The sandbox runtime: everything the runner puts inside a Run's iframe.
 * Built into one script by the `sandbox-runtime` plugin in `vite.config.ts`
 * and inlined in the iframe's `srcdoc`. Nothing here may fetch.
 */
import { consoleEntryText, loneError } from '../../console/consoleEntryText'
import { CONSOLE_CALL_CAP, OUTPUT_CAPPED_NOTICE } from '../../console/outputCap'
import { runError } from '../runError'
import type { ConsoleLevel } from '../runner'
import {
  SCRIPT_URL,
  TEST_API_PARAMETER,
  type RunRequest,
  type SandboxEvent,
  type SandboxMessage,
} from './protocol'
import { clock, expect, nameOfTestInProgress, registeredTests, runTests, test } from './testApi'

/**
 * The console methods the pad's console shows, and the level each is shown at.
 * `dir`, `table` and `trace` are shown as `log` entries of their arguments. Any
 * other method is left alone, so it reaches DevTools only.
 */
const SHOWN_AS = {
  log: 'log',
  info: 'info',
  warn: 'warn',
  error: 'error',
  debug: 'debug',
  dir: 'log',
  table: 'log',
  trace: 'log',
} satisfies Partial<Record<keyof Console, ConsoleLevel>>

type ShownMethod = keyof typeof SHOWN_AS

// The only window the request is taken from. Events go back on the port it carries.
const page = window.parent

/**
 * Hides the scrollbar of the sandbox's page and of every element in it, whenever it is added;
 * all of them still scroll. Whether a scrollbar takes up room depends on the machine's settings
 * and on its mouse or trackpad, and a hidden test must find the same layout on each (DECISIONS.md
 * D25). A sheet made by script, because the sandbox's policy blocks styles written in markup.
 *
 * It doesn't reach into a shadow root, which takes no styles from the page around it, or into
 * an iframe inside the sandbox: their scrollbars still show (a known gap, D25).
 *
 * It runs for every sandbox today, because every sandbox is a test sandbox. Ticket 36 must keep
 * it out of the Preview, which keeps the browser's own scrollbars.
 */
function hideScrollbars() {
  const sheet = new CSSStyleSheet()
  sheet.replaceSync('* { scrollbar-width: none !important }')
  document.adoptedStyleSheets.push(sheet)
}

function onRequest(request: MessageEvent<RunRequest>) {
  if (request.source !== page) return
  window.removeEventListener('message', onRequest)
  const { runId, script, requires } = request.data
  const [toPage] = request.ports
  // Bound before any user code runs, so replacing `MessagePort.prototype.postMessage` can't
  // cut the page off. It doesn't keep the port from user code: the file is evaluated below,
  // inside this listener, so while it loads it can read the port and the Run's identifier from
  // `window.event`. It can then forge events, or close the port and silence its own Run (O11).
  const postToPage = toPage.postMessage.bind(toPage)

  const send = (event: SandboxEvent) => {
    const message: SandboxMessage = { runId, event }
    postToPage(message)
  }

  // The sandbox's sign of life, sent before any user code runs: the page counts the cutoff from it.
  send({ type: 'started' })

  hideScrollbars()

  // Held before any user code runs, like the methods below, so the notice still reaches DevTools.
  const warnInDevTools = console.warn.bind(console)
  /** How many calls this Run has made to the methods below. */
  let calls = 0

  for (const method of Object.keys(SHOWN_AS) as ShownMethod[]) {
    const level = SHOWN_AS[method]
    const toDevTools = console[method].bind(console)
    console[method] = (...args: unknown[]) => {
      calls += 1
      if (calls > CONSOLE_CALL_CAP) {
        // Past the cap nothing goes to the page or to DevTools, but for one notice in each.
        if (calls === CONSOLE_CALL_CAP + 1) {
          send({ type: 'output capped' })
          warnInDevTools(OUTPUT_CAPPED_NOTICE)
        }
        return
      }
      // The original arguments, so DevTools shows live objects that can be expanded.
      toDevTools(...args)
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
    // Named, so that Chromium names the script in the stack frames that are in it.
    const named = `${script}\n//# sourceURL=${SCRIPT_URL}`
    new Function(TEST_API_PARAMETER, named)({ test, expect, clock })
  } catch (thrown) {
    send({ type: 'load error', error: runError(thrown) })
    return
  }
  send({ type: 'loaded' })
  send({ type: 'plan', tests: registeredTests() })
  void runTests(requires, send).then(() => send({ type: 'tests done' }))
}

window.addEventListener('message', onRequest)
