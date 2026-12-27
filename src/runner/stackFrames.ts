import { originalPositionFor, TraceMap } from '@jridgewell/trace-mapping'
import type { Frame } from './runner'
import { buildName, SCRIPT_LINE_OFFSET, SCRIPT_URL } from './sandbox/protocol'

/**
 * A line of a Chromium stack that is a place in the compiled script, with or
 * without a function: `    at remind (pad-run.js:47:11)`, `    at pad-run.js:54:3`.
 * Captures the line and the column, both counted from 1.
 */
const FRAME_IN_SCRIPT = new RegExp(
  `^\\s+at (?:.+ \\()?${SCRIPT_URL.replaceAll('.', '\\.')}:(\\d+):(\\d+)\\)?$`,
)

/**
 * Makes the function that turns an error's stack, as the sandbox sends it, into
 * the frames that are in the user's files, in stack order, each naming its file.
 * `files` is the names of the user's files. A frame in the hidden test, the test
 * API, the runtime or the code esbuild adds is dropped. Only Chromium's stack
 * format is read.
 */
export function stackFrames(
  sourceMap: string,
  files: readonly string[],
): (stack: string | null) => Frame[] {
  // The source map names each file as esbuild does.
  const fileOfSource = new Map(files.map((file) => [buildName(file), file]))
  // Read only when an error with a stack arrives, which most Runs never send.
  let map: TraceMap | undefined
  return (stack) => {
    // Checked, not trusted: user code can post to the page from inside the sandbox.
    if (typeof stack !== 'string') return []
    map ??= new TraceMap(sourceMap)
    const read = map
    return stack.split('\n').flatMap((stackLine) => {
      const place = FRAME_IN_SCRIPT.exec(stackLine)
      if (!place) return []
      // Lines in a source map count from 1 and columns from 0. Chromium counts both from 1.
      const line = Number(place[1]) - SCRIPT_LINE_OFFSET
      const column = Number(place[2]) - 1
      if (line < 1 || column < 0) return []
      const original = originalPositionFor(read, { line, column })
      const file = original.source === null ? undefined : fileOfSource.get(original.source)
      if (file === undefined || original.line === null) return []
      return [{ file, line: original.line, column: original.column + 1 }]
    })
  }
}
