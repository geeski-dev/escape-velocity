import { consoleEntryText, UNPRINTABLE } from '../console/consoleEntryText'
import type { SandboxError } from './sandbox/protocol'

/**
 * What user code threw, as the sandbox sends it to the page. Never throws, because
 * the Run would then end without reporting: user code can throw an error whose
 * `message` is a getter that throws, or a proxy that throws on any use.
 */
export function runError(thrown: unknown): SandboxError {
  if (isInstance(thrown, Error)) {
    return {
      name: textOf(() => thrown.name),
      message: textOf(() => thrown.message),
      stack: stackOf(thrown),
    }
  }
  return { name: '', message: consoleEntryText([thrown]), stack: null }
}

/** The error's stack text. Null if it isn't a string, or reading it throws. */
function stackOf(error: Error): string | null {
  try {
    const { stack } = error
    return typeof stack === 'string' ? stack : null
  } catch {
    return null
  }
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
    return consoleEntryText([read()])
  } catch {
    return UNPRINTABLE
  }
}
