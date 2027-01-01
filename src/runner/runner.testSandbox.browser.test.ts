/** Where the test sandbox is drawn, who can reach it, and what a form in it does. */
import { afterEach, describe, expect, it, onTestFinished } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import announcerPath from './fixtures/announcesItself.svg?no-inline'
import { drawnProblem } from './fixtures/drawnProblem/problem'
import { createRunner, type RunProblem } from './runner'
import {
  LOADED,
  log,
  NO_TESTS,
  PLACEMENT_WINDOW_SIZES,
  pollRun,
  results,
  sandboxes,
  STOPPED,
  TESTS_DONE,
  trackRuns,
  wait,
} from './testHelpers'

const { start, runToTestsDone, discardRuns } = trackRuns(createRunner())

/** Puts a focused text box on the page, as the editor is when a Run starts. */
function focusedTextBox() {
  const textBox = document.createElement('input')
  document.body.append(textBox)
  textBox.focus()
  return textBox
}

/** Whether the page knows that focus is somewhere in the sandbox. */
const sandboxHasFocus = () => document.activeElement === sandboxes()[0]

/** Collects what `announcesItself.svg` says, for as long as the test lasts. */
function hearAnnouncer() {
  const heard: unknown[] = []
  const onMessage = ({ data }: MessageEvent) => {
    if (data === 'the form was sent') heard.push(data)
  }
  window.addEventListener('message', onMessage)
  onTestFinished(() => window.removeEventListener('message', onMessage))
  return heard
}

afterEach(() => {
  discardRuns()
  document.body.innerHTML = ''
})

describe('the test sandbox', () => {
  // The hidden tests hold the sizes and the entries they expect, so passing at every window
  // size is what shows that the window's size changes none of them. One observer scrolls the
  // sandbox's page and the other an element in it, so a scrollbar on either would move what
  // they report: the test browser shows scrollbars (vitest.config.ts).
  it.each(PLACEMENT_WINDOW_SIZES)('has real focus, layout, frames and observers in a %i by %i window', async (width, height) => {
    await page.viewport(width, height)

    const events = await runToTestsDone('', drawnProblem)

    expect(results(events)).toEqual([
      ['focus() focuses an element, and its focus event is trusted', 'passed'],
      ['an element that fills the window is 1280 by 800', 'passed'],
      ['animation frames fire', 'passed'],
      ['an observer with a root reports an element scrolled into it', 'passed'],
      ['an observer with no root reports an element scrolled into the window', 'passed'],
    ])
  })

  // Each stack has its own runtime, and each has to hide them (DECISIONS.md D25). The test
  // browser shows scrollbars, so one that isn't hidden takes some of the width.
  it.each(['ts', 'react-ts'] as const)('has no scrollbars for a `%s` problem', async (stack) => {
    const events = await runToTestsDone('', {
      hiddenTestSource: `
        import { expect, test } from 'pad:test'

        test('scrolls', () => {
          const box = document.createElement('div')
          box.style.cssText = 'width: 300px; height: 200px; overflow: auto'
          const tall = document.createElement('div')
          tall.style.height = '3000px'
          box.append(tall)
          document.body.append(box, tall.cloneNode())

          const page = document.documentElement
          expect(box.scrollHeight, 'the box does not scroll').to.equal(3000)
          expect(box.clientWidth, 'the box has a scrollbar').to.equal(300)
          expect(page.scrollHeight, 'the page does not scroll').to.be.above(3000)
          expect(page.clientWidth, 'the page has a scrollbar').to.equal(1280)
        })
      `,
      requires: [],
      allowedImports: [],
      stack,
    })

    expect(results(events)).toEqual([['scrolls', 'passed']])
  })

  it('may take focus for a `react-ts` problem only', async () => {
    // A Debug Run, whose sandbox is still there when its tests are done.
    const reactRun = start('', { ...NO_TESTS, stack: 'react-ts' }, null)
    await pollRun(() => reactRun.events).toContainEqual(LOADED)
    expect(sandboxes()[0].getAttribute('allow')).toBe('focus-without-user-activation')

    const tsRun = start('', { ...NO_TESTS, stack: 'ts' })
    await pollRun(() => tsRun.events).toContainEqual(LOADED)
    expect(sandboxes()[0].hasAttribute('allow')).toBe(false)
  })

  it("leaves focus where it was when a `ts` problem's code asks for it", async () => {
    const textBox = focusedTextBox()

    await runToTestsDone(`
      const input = document.createElement('input')
      document.body.append(input)
      input.focus()
    `)

    expect(document.activeElement).toBe(textBox)
  })

  it("is not a stop for the user's Tab key", async () => {
    focusedTextBox()
    const { events } = start(`document.body.append(document.createElement('input'))`)
    await pollRun(() => events).toContainEqual(LOADED)

    await userEvent.keyboard('{Tab}')

    expect(document.activeElement).not.toBe(sandboxes()[0])
  })
})

describe('a form in the test sandbox', () => {
  /** Shows a form with one text box, already focused, and a button. */
  const SHOW_FORM = `
    import { expect, test } from 'pad:test'

    function showForm(attributes = '') {
      document.body.innerHTML = '<form ' + attributes + '><input name="q"><button>Send</button></form>'
      const form = document.querySelector('form')!
      form.querySelector('input')!.focus()
      return { form, button: form.querySelector('button')! }
    }
  `

  const formProblem = (tests: string): RunProblem => ({
    hiddenTestSource: SHOW_FORM + tests,
    requires: [],
    allowedImports: [],
    stack: 'react-ts',
  })

  it("runs the form's submit handler on a click", async () => {
    const events = await runToTestsDone(
      '',
      formProblem(`
        test('submits', () => {
          const { form, button } = showForm()
          let submits = 0
          form.addEventListener('submit', (event) => {
            event.preventDefault()
            submits += 1
          })
          button.click()
          expect(submits).to.equal(1)
        })
      `),
    )

    expect(results(events)).toEqual([['submits', 'passed']])
  })

  it("runs the form's submit handler on Enter", async () => {
    // A real key: a script's own keydown submits nothing. It lands in the sandbox because the
    // form's text box has focus there.
    const { events, ended } = start(
      '',
      formProblem(`
        test('submits', async () => {
          const { form } = showForm()
          const submitted = new Promise<void>((resolve) => {
            form.addEventListener('submit', (event) => {
              event.preventDefault()
              resolve()
            })
          })
          console.log('waiting for Enter')
          await submitted
        })
      `),
      // A Debug Run. An ordinary one's sandbox is removed as the test ends, which is while Enter is
      // still down, and Playwright then waits for ever to hear that the key came up.
      null,
    )
    await pollRun(() => events).toContainEqual(log('waiting for Enter', 'submits'))

    await userEvent.keyboard('{Enter}')
    await ended

    expect(results(events)).toEqual([['submits', 'passed']])
  })

  it("runs a React form's submit handler on a click and on Enter, through `user`", async () => {
    const app = `
      import { useState } from 'react'

      export function App() {
        const [sent, setSent] = useState<string[]>([])
        return (
          <form
            onSubmit={(event) => {
              event.preventDefault()
              setSent([...sent, String(new FormData(event.currentTarget).get('q'))])
            }}
          >
            <label>Question <input name="q" /></label>
            <button>Send</button>
            <output>{sent.join(', ')}</output>
          </form>
        )
      }
    `
    const events = await runToTestsDone(
      { 'App.tsx': app },
      {
        hiddenTestSource: `
          import { expect, render, screen, test, user } from 'pad:test'
          import { App } from './App'

          test('submits', async () => {
            render(<App />)
            await user.type(screen.getByLabelText('Question'), 'one')
            await user.click(screen.getByRole('button', { name: 'Send' }))
            expect(screen.getByRole('status').textContent).to.equal('one')
            await user.type(screen.getByLabelText('Question'), ' two{Enter}')
            expect(screen.getByRole('status').textContent).to.equal('one, one two')
          })
        `,
        requires: [],
        allowedImports: ['react'],
        stack: 'react-ts',
      },
    )

    expect(results(events)).toEqual([['submits', 'passed']])
  })

  it('sends nothing when nobody cancels the submit, and stays the same document', async () => {
    const announcer = new URL(announcerPath, location.href).href
    const attributes = `action="${announcer}"`
    const heard = hearAnnouncer()
    // A form with the same address is sent from a sandbox with no policy, so silence below is
    // a refusal and not a broken fixture.
    const unguarded = document.createElement('iframe')
    unguarded.setAttribute('sandbox', 'allow-scripts allow-forms')
    unguarded.srcdoc = `<form ${attributes}></form><script>document.forms[0].submit()</script>`
    document.body.append(unguarded)
    await pollRun(() => heard).toEqual(['the form was sent'])
    unguarded.remove()
    heard.length = 0

    const { events } = start(
      '',
      formProblem(`
        test('submits', () => {
          const { button } = showForm(${JSON.stringify(attributes)})
          button.click()
          setTimeout(() => console.log('still the same document'), 500)
        })
      `),
      // A Debug Run, whose sandbox outlives its tests.
      null,
    )

    await pollRun(() => events).toContainEqual(log('still the same document'))
    expect(heard).toEqual([])
  })
})

describe('focus that a test took', () => {
  /** Its one test focuses a text box, says so, and then does `next`. */
  const takesFocus = (next = ''): RunProblem => ({
    hiddenTestSource: `
      import { test } from 'pad:test'

      test('focuses', async () => {
        document.body.append(document.createElement('input'))
        document.querySelector('input')!.focus()
        ${next}
      })
    `,
    requires: [],
    allowedImports: [],
    stack: 'react-ts',
  })

  /** Each kind of Run, and the cutoff it is started with. */
  const RUN_KINDS = [
    ['an ordinary Run', undefined],
    ['a Debug Run', null],
  ] as const

  const neverEnds = takesFocus('await new Promise(() => {})')

  it.each(RUN_KINDS)('goes back to where it was once the tests are done, in %s', async (_, cutoffMs) => {
    const textBox = focusedTextBox()

    // The test goes on until the page has seen it take the focus.
    const { events, ended } = start(
      '',
      takesFocus(`await new Promise((resolve) => window.addEventListener('message', resolve))`),
      cutoffMs,
    )
    await pollRun(sandboxHasFocus).toBe(true)
    sandboxes()[0].contentWindow!.postMessage('go on', '*')
    await ended

    expect(events.at(-1)).toEqual(TESTS_DONE)
    expect(document.activeElement).toBe(textBox)
  })

  it.each(RUN_KINDS)('is no trouble when the test took it as its last act, in %s', async (_, cutoffMs) => {
    const textBox = focusedTextBox()

    // "Tests done" may now reach the page before the news that the sandbox has focus.
    const { ended } = start('', takesFocus(), cutoffMs)
    await ended
    await wait(50)
    await userEvent.keyboard('a')

    expect(document.activeElement).toBe(textBox)
    expect(textBox.value).toBe('a')
  })

  it('goes back when the Run is cut off', async () => {
    const textBox = focusedTextBox()

    const { events, ended } = start('', neverEnds, 500)
    await pollRun(sandboxHasFocus).toBe(true)
    await ended

    expect(events.at(-1)).toEqual(STOPPED)
    expect(document.activeElement).toBe(textBox)
  })

  it('goes back when the Run is discarded, as Stop does', async () => {
    const textBox = focusedTextBox()

    const { handle } = start('', neverEnds, null)
    await pollRun(sandboxHasFocus).toBe(true)
    handle.discard()

    expect(document.activeElement).toBe(textBox)
  })

  it('goes back when the file focuses something and then throws while loading', async () => {
    const textBox = focusedTextBox()
    const throwsLater = `
      document.body.append(document.createElement('input'))
      document.querySelector('input')!.focus()
      const start = performance.now()
      while (performance.now() - start < 100) {}
      throw new Error('broken')
    `

    const { events } = start(throwsLater, { ...NO_TESTS, stack: 'react-ts' })
    await pollRun(() => events.at(-1)?.type).toBe('load error')

    expect(document.activeElement).toBe(textBox)
  })

  it('stays where the user moved it during the tests', async () => {
    focusedTextBox()

    const { ended } = start('', neverEnds, 500)
    await pollRun(sandboxHasFocus).toBe(true)
    const other = focusedTextBox()
    await ended

    expect(document.activeElement).toBe(other)
  })

  it.each(RUN_KINDS)('leaves the page hearing keys when nothing had it before, in %s', async (_, cutoffMs) => {
    const keys: string[] = []
    const onKey = ({ key }: KeyboardEvent) => keys.push(key)
    window.addEventListener('keydown', onKey)
    onTestFinished(() => window.removeEventListener('keydown', onKey))
    expect(document.activeElement).toBe(document.body)

    const { ended } = start('', takesFocus(), cutoffMs)
    await ended
    // Long enough for the page to hear of the focus that the test took last.
    await wait(50)
    await userEvent.keyboard('a')

    expect(document.activeElement).toBe(document.body)
    expect(keys).toEqual(['a'])
  })
})
