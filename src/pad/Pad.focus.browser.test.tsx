import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { madeUpReact1 } from '../problems/MADE-UP-REACT-1/problem'
import type { Problem } from '../problems/problem'
import { pollRun, sandboxes, wait } from '../runner/testHelpers'
import {
  clickFirstLine,
  consoleLines,
  debugButton,
  editorInput,
  editorText,
  padOnProblem,
  padWithCode,
  runButton,
  setUpPadTests,
  status,
  stopButton,
  testRows,
} from './testHelpers'

// Where the keyboard focus is during and after a Run. Every click and key here is a real one.

setUpPadTests()

const RUN_KEYS = '{Control>}{Enter}{/Control}'

/**
 * A component that tries each way to take the focus from a late timer, one after another, and then
 * logs "late". It does so 100 ms after a click on its text box, and again whenever the page sends it
 * a message.
 */
const TAKES_FOCUS_LATE = `import { useEffect, useRef } from 'react'

export function App() {
  const box = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const takeFocus = () => {
    box.current?.focus()
    setTimeout(() => dialog.current?.showModal(), 20)
    setTimeout(() => window.focus(), 40)
    setTimeout(() => console.log('late'), 100)
  }
  useEffect(() => {
    window.addEventListener('message', takeFocus)
    return () => window.removeEventListener('message', takeFocus)
  }, [])
  return <main><input ref={box} onClick={() => setTimeout(takeFocus, 100)} /><dialog ref={dialog}><button>Close</button></dialog></main>
}
`

/**
 * MADE UP FOR TESTS. A React problem whose one hidden test leaves the focus in a text box. It
 * passes only if the box did get it.
 */
const focusProblem: Problem = {
  manifest: { ...madeUpReact1.manifest, files: ['App.tsx'], requires: [] },
  starter: { 'App.tsx': '' },
  hiddenTestSource: `
    import { expect, render, screen, test, user } from 'pad:test'
    import { App } from './App'

    test('focuses the box', async () => {
      render(<App />)
      await user.click(screen.getByRole('textbox'))
      expect(document.activeElement === screen.getByRole('textbox')).to.equal(true)
    })
  `,
}

/** The same problem, but its test never ends. */
const neverEndingProblem: Problem = {
  ...focusProblem,
  hiddenTestSource: focusProblem.hiddenTestSource.replace(
    '.to.equal(true)',
    '.to.equal(true)\n      await new Promise(() => {})',
  ),
}

const FOCUS_TEST_PASSED = [['focuses the box', 'passed']]

/** Types into whatever has the focus, and says whether the editor got it. */
async function typingReachesTheEditor(text: string) {
  await userEvent.keyboard(text)
  return editorText().includes(text)
}

describe('after an ordinary Run of a React problem', () => {
  it('focus is back in the editor when the Run was started from there, and stays', async () => {
    await padOnProblem(focusProblem, TAKES_FOCUS_LATE)
    await clickFirstLine()

    await userEvent.keyboard(RUN_KEYS)
    await expect.element(status()).toHaveTextContent('Tests finished')

    expect(testRows()).toEqual(FOCUS_TEST_PASSED)
    await expect.element(editorInput()).toHaveFocus()
    // Past the time the component's timers would have taken it.
    await wait(300)
    await expect.element(editorInput()).toHaveFocus()
    expect(await typingReachesTheEditor('zz')).toBe(true)
    expect(consoleLines()).toEqual([])
    expect(status().element().textContent).toBe('Tests finished')
  })

  it('focus is back on the Run button when that was clicked', async () => {
    await padOnProblem(focusProblem, TAKES_FOCUS_LATE)

    await runButton().click()
    await expect.element(status()).toHaveTextContent('Tests finished')

    expect(testRows()).toEqual(FOCUS_TEST_PASSED)
    await expect.element(runButton()).toHaveFocus()
  })
})

describe('after the tests of a Debug Run of a React problem', () => {
  it('nothing in the live sandbox can take focus, and its late output still arrives', async () => {
    await padOnProblem(focusProblem, TAKES_FOCUS_LATE)

    await debugButton().click()
    await pollRun(consoleLines).toEqual(['late'])
    expect(testRows()).toEqual(FOCUS_TEST_PASSED)
    await expect.element(debugButton()).toHaveFocus()

    await clickFirstLine()
    const [sandbox] = sandboxes()
    sandbox.contentWindow!.postMessage('again', '*')
    await pollRun(consoleLines).toEqual(['late', 'late'])

    await expect.element(editorInput()).toHaveFocus()
    expect(await typingReachesTheEditor('zz')).toBe(true)
    expect(getComputedStyle(sandbox).display).toBe('none')
  })
})

describe('a click on Stop', () => {
  it('gives focus back to where it was, when a test had it', async () => {
    await padOnProblem(neverEndingProblem, TAKES_FOCUS_LATE)

    await debugButton().click()
    await pollRun(() => document.activeElement === sandboxes()[0]).toBe(true)
    await stopButton().click()

    await expect.element(status()).toHaveTextContent('Stopped by you')
    await expect.element(debugButton()).toHaveFocus()
  })

  it('leaves focus in the editor, when the user had gone back there', async () => {
    await padOnProblem(focusProblem, TAKES_FOCUS_LATE)

    await debugButton().click()
    await pollRun(testRows).toEqual(FOCUS_TEST_PASSED)
    await clickFirstLine()
    await stopButton().click()

    await expect.element(status()).toHaveTextContent('Stopped by you')
    expect(await typingReachesTheEditor('zz')).toBe(true)
  })
})

describe('a Run of a `ts` problem', () => {
  it('takes no focus, and its late output still arrives', async () => {
    await padWithCode(`const box = document.createElement('input')
document.body.append(box)
box.focus()
setTimeout(() => { box.focus(); window.focus() }, 50)
setTimeout(() => console.log('late'), 150)
export function debounce() {}
`)
    await clickFirstLine()
    let left = 0
    editorInput().element().addEventListener('blur', () => (left += 1))

    await userEvent.keyboard(RUN_KEYS)
    await pollRun(consoleLines).toEqual(['late'])

    expect(left).toBe(0)
    await expect.element(editorInput()).toHaveFocus()
    expect(await typingReachesTheEditor('zz')).toBe(true)
  })
})
