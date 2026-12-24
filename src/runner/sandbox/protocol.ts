import type { Capability, RunEvent } from '../runner'

/** Page to sandbox, sent once, when the sandbox document has loaded. */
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

/** The events that start inside the sandbox. */
export type SandboxEvent = Extract<
  RunEvent,
  {
    type:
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

/** Sandbox to page. */
export interface SandboxMessage {
  runId: string
  event: SandboxEvent
}
