import type { TypeRow } from '../runner'
import type { TypeCheckInput } from './typeChecker'
import CheckerWorker from './worker?worker'

/** Runs type checks off the main thread, one at a time. */
export interface TypeCheckWorker {
  /**
   * Starts a check, and passes its rows to `onRows`. Returns the function that ends it, after which
   * `onRows` is not called. End a check before starting the next, or the next waits for it.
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
        worker.onmessage = null
        // It has done its work, so it is kept: its TypeScript and libraries are loaded.
        if (!isChecking) return
        isChecking = false
        // Nothing else stops a check part way. The new Worker loads while the user is still typing.
        worker.terminate()
        current = new CheckerWorker()
      }
    },
  }
}
