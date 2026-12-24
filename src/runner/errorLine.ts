import type { RunError } from './runner'

/**
 * An error on one line, joined the way JavaScript prints one: `TypeError: x is not a function`.
 *
 * In a file of its own, apart from `runError.ts`, because the page uses it too.
 * `runError.ts` brings in the console's formatter, which only the sandbox needs.
 */
export function errorLine({ name, message }: RunError): string {
  return name && message ? `${name}: ${message}` : name || message
}
