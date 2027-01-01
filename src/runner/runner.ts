import esbuildWasmURL from 'esbuild-wasm/esbuild.wasm?url'
import reactRuntimeSource from 'virtual:react-sandbox-runtime'
import plainRuntimeSource from 'virtual:sandbox-runtime'
import { compile, startCompiler, type Compiled } from './compiler'
import { focusedElement, focusOn, hasFocus, lockOutOfFocus } from './focusHandback'
import type { RunRequest, SandboxError, SandboxEvent, SandboxMessage } from './sandbox/protocol'
import { buildSandboxDocument } from './sandbox/sandboxDocument'
import { stackFrames } from './stackFrames'
import { createTypeCheckWorker } from './typeCheck/typeCheckWorker'

/** What "prepare" reports once the compiler has stopped preparing. */
export type PrepareResult = { status: 'ready' } | { status: 'failed'; error: string }

export type ConsoleLevel = 'log' | 'info' | 'warn' | 'error' | 'debug'

/**
 * Files by name: each one's name, and its text. A manifest's `files` is the names alone.
 */
export type FileTexts = Record<string, string>

/** One reason the user's code did not compile. */
export interface CompileError {
  /**
   * The file as the user knows it: `solution.ts`. Null when the error is in no one file, or
   * the compiler itself failed.
   */
  file: string | null
  /** Both counted from 1, as an editor shows them. Null when the error has no place in the file. */
  position: { line: number; column: number } | null
  text: string
  /**
   * Whether the error is that `file` lacks an export the hidden test imports from it.
   * The pad goes by this, never by the text.
   */
  missingExport: boolean
}

/** A place in one of the user's files. */
export interface Frame {
  file: string
  line: number
  column: number
}

/** Something the user's code threw. */
export interface RunError {
  /** Empty when the thrown value was not an error object; `message` is then its text. */
  name: string
  message: string
  /**
   * The frames of its stack that are in the user's files, in stack order. Empty when
   * none are, when it was not an error object, and for a failed assertion.
   */
  frames: Frame[]
}

/** What the runner does for a problem that requires it, named by its code (bank §0.2). */
export type Capability = 'clock' | 'typecheck'

/** What a problem is written in. */
export type Stack = 'react-ts' | 'ts' | 'vanilla'

/** How one hidden test ended. */
export type TestOutcome =
  | { result: 'passed' }
  | {
      result: 'failed'
      /** A failed assertion's own message, or the name and message of what was thrown. */
      message: string
      /** The rest of a failed assertion's text: what was expected and what was found. */
      detail: string | null
      /** What the test threw. Null when an assertion failed. */
      error: RunError | null
    }

/** One line under a type row. */
export interface TypeMessage {
  /** The user's file the type error is in. Null for a hint, which its hidden type test wrote. */
  file: string | null
  /** Both counted from 1, as an editor shows them. Null for a hint. */
  position: { line: number; column: number } | null
  text: string
}

/** One result of the type check: "Types check", or a block of the hidden type test. */
export interface TypeRow {
  name: string
  passed: boolean
  /**
   * Why it failed. "Types check" lists each error. A block has its hint, or nothing: TypeScript's
   * own text would repeat what the hidden type test says.
   */
  messages: TypeMessage[]
}

/**
 * What a Run emits, "types" apart. Either "compile error" alone, or "did not start" alone, or
 * "started", then "console" and "uncaught" as they happen and one of "load
 * error" and "loaded". "started" is the sandbox's sign of life, sent before any
 * user code runs; only the first is passed on. "output capped" comes in place
 * of the first "console" past the console cap. After "loaded" come "plan", one
 * "test" for each test in the plan, and "tests done". "stopped" comes at the
 * cutoff, wherever the Run has got to. Nothing follows "stopped". A Run with no
 * cutoff never emits it, and neither does one whose sandbox ended at "tests done"
 * (`endsAtTestsDone`).
 *
 * "types" keeps no place among these. A Run of a problem that requires `typecheck` emits it
 * once, as soon as the types are checked: before "started", after the sandbox's last event, or
 * anywhere between. No other event waits for it. A Run that did not compile never emits it.
 */
export type RunEvent =
  | { type: 'compile error'; errors: CompileError[] }
  | { type: 'started' }
  /**
   * `testName` is the test that was in progress at the call, or null when none was.
   * `error` is the Error the call was given as its only argument, or null for any other call.
   */
  | {
      type: 'console'
      level: ConsoleLevel
      text: string
      testName: string | null
      error: RunError | null
    }
  | { type: 'load error'; error: RunError }
  | { type: 'loaded' }
  /** The names of the hidden tests, in the order they were registered and will run. */
  | { type: 'plan'; tests: string[] }
  | ({ type: 'test'; name: string } & TestOutcome)
  /** An uncaught error or an unhandled rejection. It never changes a test's result. */
  | { type: 'uncaught'; error: RunError }
  /** The Run went past the console cap. Sent once; no "console" follows it. */
  | { type: 'output capped' }
  /**
   * Every test has reported, and so has every rejection the last one left unhandled. The sandbox
   * stays alive, unless `endsAtTestsDone` says otherwise: then this is its last event.
   */
  | { type: 'tests done' }
  | { type: 'stopped' }
  /** The sandbox did not say it was alive within the start limit. Sent alone, but for "types". */
  | { type: 'did not start' }
  /** The type check finished: "Types check", then a row for each block of the hidden type test. */
  | { type: 'types'; rows: TypeRow[] }

/** The "test" event: one hidden test's name and how it ended. */
export type TestEvent = Extract<RunEvent, { type: 'test' }>

export type RunListener = (event: RunEvent) => void

/**
 * The cutoff: how long after "started", the sandbox's sign of life, the runner
 * removes a Run's sandbox.
 */
export const CUTOFF_MS = 5_000

/**
 * The start limit: how long, from making a Run's sandbox, the runner waits for it
 * to say it is alive. A removed sandbox's process lasts about 10 s, so a sandbox
 * that lands in a stuck one's process can't start before then (ticket 21).
 */
export const START_LIMIT_MS = 10_000

/**
 * Whether a Run's test sandbox is removed once its tests are done: in an ordinary Run of a
 * `react-ts` problem (DECISIONS.md D15). Any other lives on, and its late output is heard.
 */
export const endsAtTestsDone = (stack: Stack, cutoffMs: number | null) =>
  stack === 'react-ts' && cutoffMs !== null

/** What a Run needs from a problem. */
export interface RunProblem {
  /** The source of the problem's hidden test, which imports the user's files as `./Name`. */
  hiddenTestSource: string
  /** The source of its hidden type test, if it has one. */
  hiddenTypeTestSource?: string
  /** The capabilities the problem needs. Its types are checked only if `typecheck` is one. */
  requires: Capability[]
  /** The packages the problem lets the user's code and the hidden test import. */
  allowedImports: string[]
  /**
   * What the problem is written in. A `react-ts` problem's hidden test may hold JSX, and its Run
   * gets the React runtime and a test sandbox that may take focus.
   */
  stack: Stack
}

export interface RunInput extends RunProblem {
  /**
   * The user's files: every file of the problem, in the order of its files list.
   * Missing-export errors come in that order.
   */
  files: FileTexts
  /**
   * Defaults to `CUTOFF_MS`. Tests pass a shorter one. Null for a Debug Run, which has no
   * cutoff: its sandbox lives until the Run is discarded, and it never emits "stopped".
   */
  cutoffMs?: number | null
  /** Defaults to `START_LIMIT_MS`. Tests pass a shorter one. */
  startLimitMs?: number
}

export interface RunHandle {
  /** Removes the Run's sandbox and ends its type check. Its listener hears nothing from then on. */
  discard(): void
}

export interface Runner {
  prepare(): Promise<PrepareResult>
  run(input: RunInput, listener: RunListener): RunHandle
}

export interface RunnerOptions {
  /** Where to fetch the compiler from. Defaults to the copy bundled with the app. */
  wasmURL?: string
  /**
   * The document each Run's sandbox loads. Defaults to the real one for the problem's stack;
   * tests supply others.
   */
  sandboxDocument?: string
}

/**
 * esbuild-wasm starts once per page, so a page should create one runner.
 */
export function createRunner({
  wasmURL = esbuildWasmURL,
  sandboxDocument,
}: RunnerOptions = {}): Runner {
  let discardCurrentRun = () => {}
  const typeCheckWorker = createTypeCheckWorker()

  return {
    prepare: () =>
      startCompiler(wasmURL).then(
        () => ({ status: 'ready' }),
        (error: unknown) => ({ status: 'failed', error: errorText(error) }),
      ),

    run(
      {
        files,
        hiddenTestSource,
        hiddenTypeTestSource,
        requires,
        allowedImports,
        stack: problemStack,
        cutoffMs = CUTOFF_MS,
        startLimitMs = START_LIMIT_MS,
      },
      listener,
    ) {
      discardCurrentRun()
      // After the last Run is gone: if its tests had taken focus, it is back where it was.
      const focusedBefore = focusedElement()
      let discarded = false
      let removeSandboxAndTimers = () => {}
      let endTypeCheck = () => {}
      const discard = () => {
        discarded = true
        removeSandboxAndTimers()
        endTypeCheck()
      }
      discardCurrentRun = discard

      // Beside the compile, not after it. Never settles when the problem doesn't check types.
      const typeRows = new Promise<TypeRow[]>((resolve) => {
        if (!requires.includes('typecheck')) return
        const input = { files, stack: problemStack, hiddenTypeTestSource }
        endTypeCheck = typeCheckWorker.check(input, resolve)
      })

      void startCompiler(wasmURL)
        .then(() => compile({ files, hiddenTestSource, allowedImports, stack: problemStack }))
        // Before the step that calls the listener, so only the compiler's failures are caught.
        .catch(compilerFailure)
        .then((compiled) => {
          if (discarded) return
          if ('errors' in compiled) {
            endTypeCheck()
            listener({ type: 'compile error', errors: compiled.errors })
            return
          }
          // Not before the compile is known to have worked: a Run that didn't compile has no rows.
          void typeRows.then((rows) => {
            if (!discarded) listener({ type: 'types', rows })
          })
          const { script, sourceMap } = compiled
          let alive = false
          let cutoff: ReturnType<typeof setTimeout> | undefined
          // Ends the Run if the sandbox made below doesn't say it is alive in time.
          const startLimit = setTimeout(() => {
            removeSandboxAndTimers()
            listener({ type: 'did not start' })
          }, startLimitMs)
          const request = { script, requires }
          const framesOf = stackFrames(sourceMap, Object.keys(files))
          const ownDocument = sandboxDocument ?? sandboxDocumentFor(problemStack)
          const sandbox = startSandbox(ownDocument, problemStack, focusedBefore, request, framesOf, (event) => {
            if (event.type === 'started') {
              // Only the first counts. A later one can only be from user code, which can reach
              // its Run's port while it loads (O11), and it must not restart the cutoff.
              if (alive) return
              alive = true
              clearTimeout(startLimit)
              // A Debug Run has none: its sandbox lives until the Run is discarded.
              if (cutoffMs !== null) {
                cutoff = setTimeout(() => {
                  // Silenced before "stopped" goes out, so nothing can follow it.
                  sandbox.remove()
                  listener({ type: 'stopped' })
                }, cutoffMs)
              }
            }
            // Both before the listener hears of it: nothing can follow the last event, and focus
            // is already back where it was.
            if (event.type === 'tests done' && endsAtTestsDone(problemStack, cutoffMs)) {
              removeSandboxAndTimers()
            } else if (event.type === 'tests done' || event.type === 'load error') {
              sandbox.endFocus()
            }
            // After the cutoff is set, so a listener that discards on "started" clears it.
            listener(event)
          })
          removeSandboxAndTimers = () => {
            clearTimeout(startLimit)
            clearTimeout(cutoff)
            sandbox.remove()
          }
        })

      return { discard }
    },
  }
}

function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error)
}

/**
 * A failure of the compiler itself, not of the user's code: it could not load,
 * or it broke. Reported as a compile error so the Run still ends.
 */
function compilerFailure(error: unknown): Compiled {
  const text = `The compiler failed unexpectedly: ${errorText(error)}`
  return { errors: [{ file: null, position: null, text, missingExport: false }] }
}

const PLAIN_DOCUMENT = buildSandboxDocument(plainRuntimeSource)
const REACT_DOCUMENT = buildSandboxDocument(reactRuntimeSource)

/** The sandbox document for a problem: only a `react-ts` one pays for React (DECISIONS.md D20). */
const sandboxDocumentFor = (stack: Stack) =>
  stack === 'react-ts' ? REACT_DOCUMENT : PLAIN_DOCUMENT

/**
 * The test sandbox's opacity. Not 0: Chromium would never draw it, and would slow its animation
 * frames to one a second (DECISIONS.md D25).
 */
export const TEST_SANDBOX_OPACITY = '0.01'

/**
 * The height of the line along the window's top edge that the app leaves uncovered, so a sliver
 * of the test sandbox is drawn (DECISIONS.md D25). Nothing opaque may cover it.
 */
export const UNCOVERED_STRIP_PX = 1

/** The size the test sandbox is drawn at, whatever the size of the browser window. */
const TEST_SANDBOX_WIDTH = 1280
const TEST_SANDBOX_HEIGHT = 800

/**
 * Keeps the test sandbox out of the user's sight but draws it, so that layout, animation
 * frames and `IntersectionObserver` are real in it (DECISIONS.md D14), and focus too for a
 * `react-ts` problem. It is in view, because Chromium stops the frames of a sandbox that
 * is off-screen. It is scaled to fit the window, because an observer with no root sees
 * only what the window shows. The scale changes nothing inside it.
 *
 * It is behind the app, which leaves a line of it uncovered along the window's top edge, and
 * it is almost transparent, not wholly. Chromium slows a frame that is never drawn to one
 * animation frame a second, and it takes both to be drawn (DECISIONS.md D25).
 */
function placeTestSandbox(iframe: HTMLIFrameElement, problemStack: Stack) {
  // Without this a script's `focus()` does nothing in it. No other stack has a use for focus.
  if (problemStack === 'react-ts') iframe.setAttribute('allow', 'focus-without-user-activation')
  // Out of reach of the Tab key and of screen readers. A click goes through it, below.
  iframe.tabIndex = -1
  iframe.setAttribute('aria-hidden', 'true')
  Object.assign(iframe.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    zIndex: '-1',
    width: `${TEST_SANDBOX_WIDTH}px`,
    height: `${TEST_SANDBOX_HEIGHT}px`,
    border: '0',
    opacity: TEST_SANDBOX_OPACITY,
    pointerEvents: 'none',
    transformOrigin: '0 0',
    transform: `scale(min(1, 100vw / ${TEST_SANDBOX_WIDTH}px, 100vh / ${TEST_SANDBOX_HEIGHT}px))`,
  })
}

interface RunningSandbox {
  /** Removes the sandbox and silences it. */
  remove(): void
  /** Ends its hold on focus, while it lives on: it gives back what it has, and can take no more. */
  endFocus(): void
}

/**
 * Runs a compiled script in a fresh sandbox and passes on what it reports, with
 * each error's stack turned into frames by `framesOf`. If the sandbox has focus when it
 * is removed, its tests end or the script throws as it loads, `focusedBefore` gets it.
 */
function startSandbox(
  sandboxDocument: string,
  problemStack: Stack,
  focusedBefore: HTMLElement | null,
  run: Omit<RunRequest, 'runId'>,
  framesOf: (stack: string | null) => Frame[],
  listener: RunListener,
): RunningSandbox {
  const runId = crypto.randomUUID()
  const iframe = document.createElement('iframe')
  // Scripts, and forms so that a `submit` event fires (DECISIONS.md D23); the document's
  // policy keeps a form from being sent. Without `allow-same-origin` the sandbox gets an
  // opaque origin, so it can't reach the page's document or storage.
  iframe.setAttribute('sandbox', 'allow-scripts allow-forms')
  placeTestSandbox(iframe, problemStack)
  iframe.srcdoc = sandboxDocument

  // The sandbox reports on a port of this Run's own, not to the page's window. Chromium
  // holds a window message until the sending script yields, so a log made just before a
  // loop that never ends would be lost; a port's message is delivered at once. Only this
  // Run's iframe is given the other port, so no other Run can post on this one.
  const { port1: fromSandbox, port2: toPage } = new MessageChannel()
  fromSandbox.onmessage = (message: MessageEvent<unknown>) => {
    const data = message.data as Partial<SandboxMessage> | null
    // User code can take its Run's port and post anything on it (O11). This drops a message
    // that doesn't carry this Run's identifier, such as one replayed from an earlier Run.
    if (data?.runId !== runId || !data.event) return
    listener(withFrames(data.event, framesOf))
  }

  // Once only: if user code navigates the sandbox, the script must not follow it.
  iframe.addEventListener(
    'load',
    () => {
      const request: RunRequest = { runId, ...run }
      // The sandbox's origin is opaque, so no target origin can be named.
      iframe.contentWindow?.postMessage(request, '*', [toPage])
    },
    { once: true },
  )

  document.body.append(iframe)
  // Asking for its box makes the page lay it out now. Left to the page's next frame, that
  // could come after the script had started, in a window still 0 by 0, where `focus()` does
  // nothing (ticket 24).
  iframe.getBoundingClientRect()

  let unlock: (() => void) | undefined
  return {
    remove() {
      // Without a handler, a message already on its way is dropped when it arrives.
      fromSandbox.onmessage = null
      fromSandbox.close()
      unlock?.()
      const hadFocus = hasFocus(iframe)
      iframe.remove()
      if (hadFocus) focusOn(focusedBefore)
    },
    endFocus() {
      // No other stack's sandbox can take focus. Once only, whatever user code posts (O11).
      if (problemStack === 'react-ts') unlock ??= lockOutOfFocus(iframe, focusedBefore)
    },
  }
}

/** The event with its error's stack, if it has one, replaced by the frames in the user's files. */
function withFrames(event: SandboxEvent, framesOf: (stack: string | null) => Frame[]): RunEvent {
  const mapped = ({ stack, ...error }: SandboxError): RunError => ({
    ...error,
    frames: framesOf(stack),
  })
  switch (event.type) {
    case 'console':
      return { ...event, error: event.error && mapped(event.error) }
    case 'load error':
    case 'uncaught':
      return { ...event, error: mapped(event.error) }
    case 'test':
      return event.result === 'passed' ? event : { ...event, error: event.error && mapped(event.error) }
    default:
      return event
  }
}
