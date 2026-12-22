import { temporaryConsoleText } from '../console/temporaryConsoleText'
import type { RunError } from './runner'

/** What user code threw, as the runner reports it. */
export function runError(thrown: unknown): RunError {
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

/** An error on one line, joined the way JavaScript prints one: `TypeError: x is not a function`. */
export function errorLine({ name, message }: RunError): string {
  return name && message ? `${name}: ${message}` : name || message
}
