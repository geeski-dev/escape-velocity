import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { pollRun } from '../runner/testHelpers'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import {
  ALL_PASSED,
  consoleLines,
  editorInput,
  editorPanel,
  editorText,
  fillEditor,
  padReadyToRun,
  padWithEditor,
  press,
  setUpPadTests,
  SHOWN_NAMES,
  status,
  testOutputLine,
  testRows,
  unmountPad,
} from './testHelpers'

// The user's draft: kept in the browser's storage, restored on return, dropped by a Reset.
// Every test drives the pad, so a pad that never calls the draft store fails here.

setUpPadTests()

/** Where JSU-1's draft is kept. Written out by hand: changing it would lose the user's draft. */
const DRAFT_KEY = 'escape-velocity:draft:JSU-1'

const savedDraft = () => localStorage.getItem(DRAFT_KEY)

const resetButton = () => editorPanel().getByRole('button', { name: 'Reset to starter' })
const dialog = () => page.getByRole('dialog', { name: 'Reset to starter?' })
/** A button in the dialog that "Reset to starter" opens. */
const answer = (name: string) => dialog().getByRole('button', { name })

describe('the smoke test', () => {
  it('fails all eight tests on the starter, then passes all eight on a draft of the reference solution', async () => {
    await padReadyToRun()
    press('Run')
    await expect.element(status()).toHaveTextContent('Sandbox live: listening for late output')
    expect(testRows().map(([name, label]) => [name, label])).toEqual(
      SHOWN_NAMES.map((name) => [name, 'failed']),
    )
    expect(testOutputLine('0 of 8 passed').element()).toBeVisible()

    unmountPad()
    localStorage.setItem(DRAFT_KEY, `${referenceSolution}\nconsole.log('from the draft')`)
    await padReadyToRun()

    // Nothing of the last Run is kept.
    expect(testOutputLine('Run to see results').element()).toBeVisible()
    expect(testRows()).toEqual([])
    expect(consoleLines()).toEqual([])
    press('Run')
    await pollRun(testRows).toEqual(ALL_PASSED)
    expect(testOutputLine('8 of 8 passed').element()).toBeVisible()
    expect(consoleLines()).toEqual(['from the draft'])
  })
})

describe('the draft', () => {
  it('is saved with every key typed into the editor', async () => {
    await padWithEditor()
    expect(savedDraft()).toBeNull()
    await editorPanel().getByText('debounce').click()
    await expect.element(editorInput()).toHaveFocus()

    await userEvent.keyboard('{Home}a')
    expect(savedDraft()).toBe(editorText())
    await userEvent.keyboard('b')

    expect(savedDraft()).toBe(editorText())
    expect(savedDraft()).toMatch(/^ab/)
  })

  it.each([
    ['the code as it was left', 'const mine = 1\n'],
    ['an empty editor when it was left empty', ''],
  ])('is restored when the pad is opened again: %s', async (_, code) => {
    await padWithEditor()
    await fillEditor(code)

    unmountPad()
    await padWithEditor()

    expect(editorText()).toBe(code)
  })
})

describe('Reset to starter', () => {
  /** Mounts a pad with a draft of the user's in it, and presses "Reset to starter". */
  async function padAskingToReset() {
    localStorage.setItem(DRAFT_KEY, 'const mine = 1')
    await padReadyToRun()
    await resetButton().click()
  }

  it('asks inside the page first, and changes nothing until it is answered', async () => {
    await padAskingToReset()

    await expect.element(dialog()).toBeVisible()
    expect(editorText()).toBe('const mine = 1')
    expect(savedDraft()).toBe('const mine = 1')
  })

  it('puts the starter in the editor and removes the draft once confirmed', async () => {
    await padAskingToReset()

    await answer('Reset').click()

    await expect.element(dialog()).not.toBeInTheDocument()
    expect(editorText()).toBe(jsu1.starter['solution.ts'])
    expect(savedDraft()).toBeNull()
  })

  it('makes the next Run run the starter', async () => {
    await padAskingToReset()
    await answer('Reset').click()

    press('Run')

    // The starter exports `debounce` and the draft did not, so only the starter gets this far.
    await expect.element(testOutputLine('0 of 8 passed')).toBeVisible()
  })

  it('is undone by Cmd+Z, which brings the code back and saves it as the draft again', async () => {
    localStorage.setItem(DRAFT_KEY, 'const mine = 1')
    await padReadyToRun()
    // An edit just before the Reset, which the undo must not take back as well.
    await editorPanel().getByText('mine').click()
    await userEvent.keyboard('{End}2')
    await resetButton().click()
    await answer('Reset').click()
    expect(editorText()).toBe(jsu1.starter['solution.ts'])

    // With no click first: the Reset leaves the focus in the editor.
    // Monaco's undo is Cmd+Z on a Mac and Ctrl+Z elsewhere, such as CI's Linux.
    await userEvent.keyboard('{ControlOrMeta>}z{/ControlOrMeta}')

    expect(editorText()).toBe('const mine = 12')
    expect(savedDraft()).toBe('const mine = 12')
  })

  it('keeps the Run shortcut from doing anything while it asks', async () => {
    await padAskingToReset()
    await expect.element(dialog()).toBeVisible()

    await userEvent.keyboard('{Meta>}{Enter}{/Meta}')

    expect(status().element().textContent).toBe('')
    expect(testOutputLine('Run to see results').element()).toBeInTheDocument()
    expect(dialog().element()).toBeVisible()
  })

  it('changes nothing when cancelled', async () => {
    await padAskingToReset()

    await answer('Cancel').click()

    await expect.element(dialog()).not.toBeInTheDocument()
    expect(editorText()).toBe('const mine = 1')
    expect(savedDraft()).toBe('const mine = 1')
  })
})

describe('storage that fails', () => {
  // Monaco has alerts of its own, outside the pad.
  const notice = () => page.getByRole('main').getByRole('alert')
  const NOTICE = 'Your draft isn’t being saved: the browser’s storage is unavailable or full.'

  /**
   * Stands in for blocked storage, where reaching `localStorage` at all throws. The error is
   * made up for the test, not copied from a browser.
   */
  function blockStorage() {
    vi.spyOn(window, 'localStorage', 'get').mockImplementation(() => {
      throw new DOMException('Access is denied for this document.', 'SecurityError')
    })
  }

  afterEach(() => vi.restoreAllMocks())

  it('shows a notice when it throws on read and on write, and a Run still works', async () => {
    blockStorage()

    await padReadyToRun()

    await expect.element(editorInput()).toBeInTheDocument()
    // Before any edit: the user hears of it before writing anything.
    expect(notice().element().textContent).toBe(NOTICE)
    expect(editorText()).toBe(jsu1.starter['solution.ts'])
    await fillEditor(`${referenceSolution}\nconsole.log('still runs')`)
    expect(notice().element().textContent).toBe(NOTICE)
    press('Run')
    await pollRun(testRows).toEqual(ALL_PASSED)
    expect(consoleLines()).toEqual(['still runs'])
  })

  it('does not stop a Reset', async () => {
    blockStorage()
    await padReadyToRun()
    await fillEditor('const mine = 1')

    await resetButton().click()
    await answer('Reset').click()

    expect(editorText()).toBe(jsu1.starter['solution.ts'])
    expect(notice().element()).toBeVisible()
  })

  it('shows the notice once it is full, and takes it away when a save works again', async () => {
    await padReadyToRun()
    expect(notice().query()).toBeNull()

    // Really full: 5 MiB is more than Chromium keeps for one origin.
    await fillEditor('x'.repeat(5 * 1024 * 1024 + 1))
    await expect.element(notice()).toBeVisible()
    await fillEditor('short again')

    await expect.element(notice()).not.toBeInTheDocument()
    expect(savedDraft()).toBe('short again')
  })
})
