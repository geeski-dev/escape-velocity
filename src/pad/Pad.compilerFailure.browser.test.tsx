import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import '../theme.css'
import { createRunner } from '../runner/runner'
import { Pad } from './Pad'

// In its own file: a page can start the compiler once, and this page must fail to.
it('says the compiler failed to load, with the error text and a prompt to reload', async () => {
  const notWasm = 'data:application/wasm;base64,AAAA'
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(<Pad runner={createRunner({ wasmURL: notWasm })} />)

  try {
    const status = page.getByRole('status')
    // The error text in the middle is Chromium's own; see runner.prepareFailure.browser.test.ts.
    await expect
      .element(status)
      .toMatchTextContent(/^Compiler failed to load: .*WebAssembly.* Reload the page to try again\.$/)
    await expect.element(page.getByRole('button', { name: 'Run' })).toBeDisabled()
  } finally {
    root.unmount()
    container.remove()
  }
})
