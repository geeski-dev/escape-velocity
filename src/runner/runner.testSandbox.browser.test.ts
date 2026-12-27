/** Where the test sandbox is drawn and who can reach it. */
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { drawnProblem } from './fixtures/drawnProblem/problem'
import { createRunner, type RunEvent } from './runner'
import { LOADED, NO_TESTS, pollRun, sandboxes, trackRuns } from './testHelpers'

const { start, runToTestsDone, discardRuns } = trackRuns(createRunner())

/** What each hidden test reported: its name, then "passed" or why it failed. */
const results = (events: RunEvent[]) =>
  events
    .filter((event) => event.type === 'test')
    .map((event) => [event.name, event.result === 'passed' ? 'passed' : event.message])

/** Puts a focused text box on the page, as the editor is when a Run starts. */
function focusedTextBox() {
  const textBox = document.createElement('input')
  document.body.append(textBox)
  textBox.focus()
  return textBox
}

afterEach(() => {
  discardRuns()
  document.body.innerHTML = ''
})

describe('the test sandbox', () => {
  // The hidden tests hold the sizes and the entries they expect, so passing at every window
  // size is what shows that the window's size changes none of them.
  it.each([
    [1280, 800],
    [1182, 800],
    [900, 600],
  ])('has real focus, layout, frames and observers in a %i by %i window', async (width, height) => {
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

  it('may take focus for a `react-ts` problem only', async () => {
    const reactRun = start('', { ...NO_TESTS, stack: 'react-ts' })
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
