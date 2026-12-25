import type { Capability, RunError, RunEvent } from '../runner'

/**
 * Page to sandbox, sent once, when the sandbox document has loaded. It carries
 * the Run's port, on which the sandbox sends every `SandboxMessage`.
 */
export interface RunRequest {
  runId: string
  /** The compiled script, ready to evaluate. */
  script: string
  /** The capabilities the problem's hidden test needs. */
  requires: Capability[]
}

/**
 * The name the compiled script reads the test API by. The compiler writes it
 * into the script, and the sandbox passes the test API in under it.
 */
export const TEST_API_PARAMETER = '__padTestApi'

/** The user's file, under the name every message shows for it. */
export const USER_FILE = 'solution.ts'

/** The esbuild namespace the compiled script's files live in. */
export const BUILD_NAMESPACE = 'pad'

/**
 * The name the user's file has among the compiled script's source map's sources.
 * esbuild names a file in a namespace `namespace:path`.
 */
export const USER_FILE_SOURCE = `${BUILD_NAMESPACE}:${USER_FILE}`

/**
 * The name the sandbox gives the compiled script, with a `sourceURL` comment.
 * Chromium then names it in every stack frame that is in it, which is how the
 * page tells those frames from the runtime's.
 */
export const SCRIPT_URL = 'pad-run.js'

/**
 * How many lines Chromium puts before the script in a stack frame's line. The
 * sandbox evaluates the script as the body of a `new Function`, and Chromium
 * counts the function's own two opening lines. Checked in Chromium by the
 * runner's stack-frame tests.
 */
export const SCRIPT_LINE_OFFSET = 2

/**
 * An error as the sandbox sends it. The page turns the stack into frames, so the
 * raw stack, which holds places in the compiled script, never reaches a listener.
 */
export interface SandboxError {
  name: string
  message: string
  /** The error's own stack text, as Chromium wrote it. Null when it has none. */
  stack: string | null
}

/** An event with its error, if it has one, as the sandbox sends it. */
type Sent<E> = E extends unknown ? { [K in keyof E]: K extends 'error' ? SentError<E[K]> : E[K] } : never

type SentError<T> = T extends RunError ? SandboxError : T

/** The events that start inside the sandbox. */
export type SandboxEvent = Sent<
  Extract<
    RunEvent,
    {
      type:
        | 'started'
        | 'console'
        | 'load error'
        | 'loaded'
        | 'plan'
        | 'test'
        | 'uncaught'
        | 'output capped'
        | 'tests done'
    }
  >
>

/** The "test" event as the sandbox sends it. */
export type SandboxTestEvent = Extract<SandboxEvent, { type: 'test' }>

/** Sandbox to page, on the Run's port. */
export interface SandboxMessage {
  runId: string
  event: SandboxEvent
}
