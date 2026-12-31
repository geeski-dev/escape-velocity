import type { Capability, RunError, RunEvent } from '../runner'

/**
 * Page to sandbox, sent once, when the sandbox document has loaded. It carries
 * the Run's port, on which the sandbox sends every `SandboxMessage`.
 */
export interface RunRequest {
  runId: string
  /** The compiled script, ready to evaluate. */
  script: string
  /** The capabilities the problem needs. The sandbox supplies those that its hidden test uses. */
  requires: Capability[]
}

/**
 * The name the compiled script reads the test API by. The compiler writes it
 * into the script, and the sandbox passes the test API in under it.
 */
export const TEST_API_PARAMETER = '__padTestApi'

/**
 * The name the compiled script reads the problem's packages by, as an object keyed by the
 * path each is imported by. The sandbox passes them in, as it does the test API.
 */
export const PACKAGES_PARAMETER = '__padPackages'

/** Every path that the React runtime has something for. The plain runtime provides no package. */
export const REACT_PACKAGE_PATHS = [
  'react',
  // What esbuild writes for JSX: React's automatic runtime.
  'react/jsx-runtime',
  'react-dom',
] as const

/** What the React runtime passes in under `PACKAGES_PARAMETER`. */
export type ReactPackages = Record<(typeof REACT_PACKAGE_PATHS)[number], unknown>

/**
 * The esbuild namespace the compiled script's files live in. esbuild names a file in
 * it `namespace:path`, which is the name a user's file has among the sources of the
 * compiled script's source map.
 */
export const BUILD_NAMESPACE = 'pad'

/** The name esbuild gives a file of the build: `pad:solution.ts`. */
export const buildName = (file: string) => `${BUILD_NAMESPACE}:${file}`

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
