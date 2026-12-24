import { temporaryConsoleText, UNPRINTABLE } from '../console/temporaryConsoleText'
import type { RunError } from './runner'

/**
 * What user code threw, as the runner reports it. Never throws, because the Run
 * would then end without reporting: user code can throw an error whose `message`
 * is a getter that throws, or a proxy that throws on any use.
 */
export function runError(thrown: unknown): RunError {
  if (isInstance(thrown, Error)) {
    return {
      name: textOf(() => thrown.name),
      message: textOf(() => thrown.message),
      frames: [],
    }
  }
  return { name: '', message: temporaryConsoleText(thrown), frames: [] }
}

/** `instanceof` for a value user code threw. A proxy can make the plain operator throw. */
export function isInstance<T>(thrown: unknown, type: new (...args: never[]) => T): thrown is T {
  try {
    return thrown instanceof type
  } catch {
    return false
  }
}

function textOf(read: () => unknown): string {
  try {
    return temporaryConsoleText(read())
  } catch {
    return UNPRINTABLE
  }
}
