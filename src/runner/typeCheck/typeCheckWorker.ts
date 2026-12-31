import type { TypeRow } from '../runner'
import type { TypeCheckInput } from './typeChecker'
import CheckerWorker from './worker?worker'

/** Runs type checks off the main thread, one at a time. */
export interface TypeCheckWorker {
  /**
   * Starts a check, and passes its rows to `onRows`. Returns the function that ends it, after which
   * `onRows` is not called. Ending a check that is over does nothing. End a check before starting the next, or the next waits for it.
   */
  check(input: TypeCheckInput, onRows: (rows: TypeRow[]) => void): () => void
}

/**
 * Starts no Worker until the first check: TypeScript is about 9 MB, and only a problem that checks
 * types needs it (DECISIONS.md D18).
 */
export function createTypeCheckWorker(): TypeCheckWorker {
  let current: Worker | undefined

  return {
    check(input, onRows) {
      const worker = (current ??= new CheckerWorker())
      let isChecking = true
      worker.onmessage = ({ data }: MessageEvent<TypeRow[]>) => {
        isChecking = false
        onRows(data)
      }
      worker.postMessage(input)

      return () => {
        // Its work is done, so the Worker is kept: its TypeScript and libraries are loaded. A later
        // check may be using it by now.
        if (!isChecking) return
        isChecking = false
        worker.onmessage = null
        // Nothing else stops a check part way. The new Worker loads while the user is still typing.
        worker.terminate()
        current = new CheckerWorker()
      }
    },
  }
}
