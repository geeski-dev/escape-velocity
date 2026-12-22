import { flushSync } from 'react-dom'
import { createRoot, type Root } from 'react-dom/client'
import { afterEach, describe, expect, it } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import '../theme.css'
import { createRunner } from '../runner/runner'
import { Pad } from './Pad'

const runner = createRunner()

let root: Root | undefined
let container: HTMLElement | undefined

/** Mounts the pad and returns once its first render is in the document. */
function mountPad() {
  container = document.createElement('div')
  document.body.append(container)
  root = createRoot(container)
  flushSync(() => root?.render(<Pad runner={runner} />))
}

function unmountPad() {
  root?.unmount()
  container?.remove()
  root = undefined
  container = undefined
}

afterEach(unmountPad)

const codeBox = () => page.getByRole('textbox', { name: 'Code' })
const runButton = () => page.getByRole('button', { name: 'Run' })
const status = () => page.getByRole('status')
const padConsole = () => page.getByRole('log', { name: 'Console' })

/** The text of each console entry, in the order shown. */
const consoleLines = () => Array.from(padConsole().element().children, (entry) => entry.textContent)

/** Types code into a mounted pad and waits until it can run. */
async function padWithCode(code: string) {
  mountPad()
  await userEvent.fill(codeBox(), code)
  await expect.element(runButton()).toBeEnabled()
}

/** Clicks and returns once React has rendered the result, before any Run event can arrive. */
function press(name: string) {
  const button = page.getByRole('button', { name }).element() as HTMLButtonElement
  flushSync(() => button.click())
}

describe('the pad shell', () => {
  it('shows a text box, a Run control and a console area', async () => {
    mountPad()

    await expect.element(codeBox()).toBeVisible()
    await expect.element(runButton()).toBeVisible()
    await expect.element(padConsole()).toBeVisible()
  })
})

describe('the Run control', () => {
  it('reads "Preparing…" and is disabled until the compiler is ready', async () => {
    mountPad()

    const preparing = page.getByRole('button', { name: 'Preparing…' }).query()
    expect(preparing).toBeDisabled()

    await expect.element(runButton()).toBeEnabled()
  })
})

describe('a Run', () => {
  it('prints what the code logs and says when the file has loaded', async () => {
    mountPad()
    await userEvent.fill(
      codeBox(),
      `console.log('hello from the pad'); setTimeout(() => console.log('and later'), 30)`,
    )
    await expect.element(runButton()).toBeEnabled()

    press('Run')
    expect(status().element()).toHaveTextContent('Running…')

    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    await expect.poll(consoleLines).toEqual(['hello from the pad', 'and later'])
  })

  it('shows each console level in its own colour', async () => {
    await padWithCode(`
      console.log('a log')
      console.info('some info')
      console.warn('a warning')
      console.error('an error')
      console.debug('a debug line')
    `)

    press('Run')
    await expect
      .poll(consoleLines)
      .toEqual(['a log', 'some info', 'a warning', 'an error', 'a debug line'])

    const colours = Array.from(
      padConsole().element().children,
      (entry) => getComputedStyle(entry).color,
    )
    expect(new Set(colours).size).toBe(5)
  })

  it('clears the console at once when Run is pressed, and discards the earlier Run', async () => {
    await padWithCode(`setInterval(() => console.log('tick'), 5)`)
    press('Run')
    await expect.poll(consoleLines).toContain('tick')

    await userEvent.fill(codeBox(), `setTimeout(() => console.log('second Run'), 40)`)
    press('Run')
    expect(consoleLines()).toEqual([])

    await expect.poll(consoleLines).toEqual(['second Run'])
  })

  it('removes its sandbox when the pad goes away', async () => {
    await padWithCode(`console.log('here')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['here'])
    expect(document.querySelectorAll('iframe')).toHaveLength(1)

    unmountPad()

    expect(document.querySelectorAll('iframe')).toHaveLength(0)
  })
})

describe('the Clear button', () => {
  it('empties the console', async () => {
    await padWithCode(`console.log('one'); console.log('two')`)
    press('Run')
    await expect.poll(consoleLines).toEqual(['one', 'two'])

    press('Clear')

    expect(consoleLines()).toEqual([])
  })
})
