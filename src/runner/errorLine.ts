import type { RunError } from './runner'
import type { SandboxError } from './sandbox/protocol'

/**
 * An error on one line, joined the way JavaScript prints one: `TypeError: x is not a function`.
 *
 * The page gives it a `RunError`, and the sandbox the error it is about to send.
 *
 * In a file of its own, apart from `runError.ts`, because the page uses it too.
 * `runError.ts` brings in the console's formatter, which only the sandbox needs.
 */
export function errorLine({ name, message }: RunError | SandboxError): string {
  return name && message ? `${name}: ${message}` : name || message
}
