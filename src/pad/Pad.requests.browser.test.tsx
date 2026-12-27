import { createRoot } from 'react-dom/client'
import { expect, it } from 'vitest'
import { page } from 'vitest/browser'
import '../theme.css'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import { createRunner } from '../runner/runner'
import { monaco } from './monaco'
import { Pad } from './Pad'

// In its own file: a page loads the editor and the compiler once, and this test has to see
// the requests that takes.
it('makes every request to its own origin, from mounting the pad through both Runs of the smoke test', async () => {
  const requested: string[] = []
  // An observer and not `getEntriesByType`, whose buffer drops entries once it is full.
  const record = (entries: PerformanceEntryList) => {
    requested.push(...entries.map((entry) => entry.name))
  }
  const observer = new PerformanceObserver((list) => record(list.getEntries()))
  observer.observe({ type: 'resource' })

  const container = document.createElement('div')
  document.body.append(container)
  const root = createRoot(container)
  root.render(<Pad runner={createRunner()} problem={jsu1} />)
  try {
    await expect.element(page.getByRole('textbox', { name: 'Code' })).toBeInTheDocument()
    await page.getByRole('button', { name: 'Run' }).click()
    // The count of passed tests shows before any test has run. This shows once they all have.
    await expect
      .element(page.getByRole('status'))
      .toHaveTextContent('Sandbox live: listening for late output')
    await expect.element(page.getByText('0 of 8 passed', { exact: true })).toBeVisible()

    // The smoke test's second half: the reference solution, in the same pad.
    monaco.editor.getEditors()[0].setValue(referenceSolution)
    await page.getByRole('button', { name: 'Run' }).click()
    // Only a finished second Run can show this: the first one passed none.
    await expect.element(page.getByText('8 of 8 passed', { exact: true })).toBeVisible()

    // The editor's own worker, so that an empty list can't pass by a broken observer.
    await expect.poll(() => requested.some((url) => url.includes('ts.worker'))).toBe(true)
  } finally {
    root.unmount()
    container.remove()
    // The edit above saved a draft.
    localStorage.clear()
    // The observer is told of requests a little after they happen. Disconnecting drops the
    // ones it has not been told of yet, so read those first.
    record(observer.takeRecords())
    observer.disconnect()
  }

  expect(requested.filter((url) => new URL(url).origin !== location.origin)).toEqual([])
})
