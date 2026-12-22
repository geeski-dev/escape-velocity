import { expect, it } from 'vitest'
import { createRunner } from './runner'

// In its own file: a page can start the compiler once, and this page must fail to.
it('reports failed, with the error text, when the compiler cannot load', async () => {
  const notWasm = 'data:application/wasm;base64,AAAA'
  const runner = createRunner({ wasmURL: notWasm })

  const result = await runner.prepare()

  // The text is Chromium's own, seen on this machine as "WebAssembly.instantiateStreaming():
  // expected 4 bytes, fell off end @+0". Only its subject is pinned, so a browser update
  // that rewords it doesn't break the test.
  expect(result).toEqual({ status: 'failed', error: expect.stringContaining('WebAssembly') })
})
