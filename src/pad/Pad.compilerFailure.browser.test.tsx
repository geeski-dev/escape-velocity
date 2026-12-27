import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import '../theme.css'
import { jsu1 } from '../problems/JSU-1/problem'
import { createRunner, type Runner } from '../runner/runner'
import { Pad } from './Pad'

// In its own file: a page can start the compiler once, and this page must fail to.
const notWasm = 'data:application/wasm;base64,AAAA'
const failingRunner = createRunner({ wasmURL: notWasm })

/** Mounts the pad, runs the test's checks, and takes the pad away again. */
async function withPad(runner: Runner, check: () => Promise<void>) {
  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(<Pad runner={runner} problem={jsu1} />)
  try {
    await check()
  } finally {
    root.unmount()
    container.remove()
  }
}

const status = () => page.getByRole('status')
const runButton = () => page.getByRole('button', { name: 'Run' })

// The error text in the middle of each message is Chromium's own; see
// runner.prepareFailure.browser.test.ts.

it('says the compiler failed to load, with the error text and a prompt to reload', async () => {
  await withPad(failingRunner, async () => {
    await expect
      .element(status())
      .toMatchTextContent(/^Compiler failed to load: .*WebAssembly.* Reload the page to try again\.$/)
    await expect.element(runButton()).toBeDisabled()
  })
})

it('shows a compiler that fails during a Run in the console, with no file name', async () => {
  // Reports ready so Run can be pressed, as if the compiler broke after it had loaded.
  const breaksOnRun: Runner = {
    prepare: () => Promise.resolve({ status: 'ready' }),
    run: (input, listener) => failingRunner.run(input, listener),
  }

  await withPad(breaksOnRun, async () => {
    await runButton().click()

    await expect
      .element(page.getByRole('log', { name: 'Console' }))
      .toMatchTextContent(/^The compiler failed unexpectedly: .*WebAssembly/)
    await expect.element(status()).toHaveTextContent('Did not compile')
  })
})
