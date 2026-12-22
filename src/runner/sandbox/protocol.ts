import type { RunEvent } from '../runner'

/** Page to sandbox, sent once, when the sandbox document has loaded. */
export interface RunRequest {
  runId: string
  /** The compiled script, ready to evaluate. */
  script: string
}

/** The events that start inside the sandbox. */
export type SandboxEvent = Extract<RunEvent, { type: 'console' | 'load error' | 'loaded' }>

/** Sandbox to page. */
export interface SandboxMessage {
  runId: string
  event: SandboxEvent
}
