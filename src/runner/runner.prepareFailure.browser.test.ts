import { expect, it } from 'vitest'
import { createRunner, type RunEvent } from './runner'
import { NO_TESTS, oneFile } from './testHelpers'

// In its own file: a page can start the compiler once, and this page must fail to.
const notWasm = 'data:application/wasm;base64,AAAA'
const runner = createRunner({ wasmURL: notWasm })

// The compiler's error text is Chromium's own, seen on this machine as
// "WebAssembly.instantiateStreaming(): expected 4 bytes, fell off end @+0". Only its subject
// is pinned, so a browser update that rewords it doesn't break these tests.

it('reports failed, with the error text, when the compiler cannot load', async () => {
  const result = await runner.prepare()

  expect(result).toEqual({ status: 'failed', error: expect.stringContaining('WebAssembly') })
})

it('ends a Run with a compile error that says the compiler failed', async () => {
  const events: RunEvent[] = []
  runner.run({ files: oneFile(`console.log('never runs')`), ...NO_TESTS }, (event) => events.push(event))

  await expect.poll(() => events).not.toHaveLength(0)

  expect(events).toEqual([
    {
      type: 'compile error',
      errors: [
        {
          file: null,
          position: null,
          text: expect.stringMatching(/^The compiler failed unexpectedly: .*WebAssembly/),
          missingExport: false,
        },
      ],
    },
  ])
  expect(document.querySelectorAll('iframe')).toHaveLength(0)
})
