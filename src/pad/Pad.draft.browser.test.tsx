import { afterEach, describe, expect, it, vi } from 'vitest'
import { page, userEvent } from 'vitest/browser'
import { pollRun } from '../runner/testHelpers'
import { jsu1 } from '../problems/JSU-1/problem'
import referenceSolution from '../problems/JSU-1/reference/solution.ts?raw'
import { madeUpTypes1 } from '../problems/MADE-UP-TYPES-1/problem'
import { MADE_UP_ORBIT } from '../problems/madeUpManifests'
import type { Problem } from '../problems/problem'
import {
  ALL_PASSED,
  clickFirstLine,
  consoleLines,
  editorInput,
  editorPanel,
  editorText,
  fillEditor,
  mountedEditor,
  mountPad,
  openEditorTab,
  padReadyToRun,
  padWithEditor,
  press,
  renderPad,
  runner,
  setUpPadTests,
  SHOWN_NAMES,
  status,
  testOutputLine,
  testRows,
  UNDO,
  unmountPad,
} from './testHelpers'

// The user's drafts: kept in the browser's storage, restored on return, dropped by a Reset.
// Every test drives the pad, so a pad that never calls the draft store fails here.

setUpPadTests()

/** Where the draft of JSU-1's file is kept. Written out by hand: changing it would lose the user's draft. */
const DRAFT_KEY = 'escape-velocity:draft:JSU-1/solution.ts'
/** Where JSU-1's draft was kept before each file had its own. */
const OLD_DRAFT_KEY = 'escape-velocity:draft:JSU-1'

const savedDraft = () => localStorage.getItem(DRAFT_KEY)
const oldDraft = () => localStorage.getItem(OLD_DRAFT_KEY)

/** Where the drafts of MADE-UP-TYPES-1's two files are kept. */
const TWO_DRAFT_KEYS = {
  'solution.ts': 'escape-velocity:draft:MADE-UP-TYPES-1/solution.ts',
  'words.ts': 'escape-velocity:draft:MADE-UP-TYPES-1/words.ts',
}

/** Opens each of MADE-UP-TYPES-1's files in turn, the first one last, and returns their texts. */
async function textOfBoth() {
  await openEditorTab('words.ts')
  const words = editorText()
  await openEditorTab('solution.ts')
  return { 'solution.ts': editorText(), 'words.ts': words }
}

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
    await clickFirstLine()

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

describe('the drafts of two files', () => {
  it('are saved apart as each is typed in, and both are there when the pad is opened again', async () => {
    const { starter } = madeUpTypes1
    await padWithEditor(madeUpTypes1)
    await clickFirstLine()
    await userEvent.keyboard('{Home}a')
    // Only a file that was typed in has a draft.
    expect({ ...localStorage }).toEqual({
      [TWO_DRAFT_KEYS['solution.ts']]: `a${starter['solution.ts']}`,
    })
    await openEditorTab('words.ts')
    await userEvent.keyboard('b')

    expect({ ...localStorage }).toEqual({
      [TWO_DRAFT_KEYS['solution.ts']]: `a${starter['solution.ts']}`,
      [TWO_DRAFT_KEYS['words.ts']]: `b${starter['words.ts']}`,
    })
    unmountPad()
    await padWithEditor(madeUpTypes1)

    expect(await textOfBoth()).toEqual({
      'solution.ts': `a${starter['solution.ts']}`,
      'words.ts': `b${starter['words.ts']}`,
    })
  })
})

describe('a draft saved before each file had its own', () => {
  it('opens as the code of JSU-1\'s file, and moves to that file\'s key', async () => {
    localStorage.setItem(OLD_DRAFT_KEY, 'const mine = 1')

    await padWithEditor()

    expect(editorText()).toBe('const mine = 1')
    expect(savedDraft()).toBe('const mine = 1')
    expect(oldDraft()).toBeNull()
  })

  it('neither replaces a newer one nor is deleted', async () => {
    localStorage.setItem(OLD_DRAFT_KEY, 'const older = 1')
    localStorage.setItem(DRAFT_KEY, 'const newer = 2')

    await padWithEditor()

    expect(editorText()).toBe('const newer = 2')
    expect(savedDraft()).toBe('const newer = 2')
    expect(oldDraft()).toBe('const older = 1')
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

  it('removes the drafts of all the problem\'s files, and no other problem\'s', async () => {
    // MADE UP FOR TESTS: no real problem has two files yet.
    const twoFiles: Problem = {
      manifest: { ...MADE_UP_ORBIT, id: 'MADE-UP-TWO-FILES', files: ['solution.ts', 'words.ts'] },
      starter: { 'solution.ts': '// made-up starter\n', 'words.ts': '// made-up words\n' },
      hiddenTestSource: '',
    }
    localStorage.setItem('escape-velocity:draft:MADE-UP-TWO-FILES/solution.ts', 'const mine = 1')
    localStorage.setItem('escape-velocity:draft:MADE-UP-TWO-FILES/words.ts', 'const word = 2')
    localStorage.setItem(DRAFT_KEY, 'const other = 3')
    mountPad(runner, twoFiles)
    await expect.element(resetButton()).toBeEnabled()
    expect(editorText()).toBe('const mine = 1')
    await resetButton().click()

    await answer('Reset').click()

    expect(editorText()).toBe('// made-up starter\n')
    expect({ ...localStorage }).toEqual({ [DRAFT_KEY]: 'const other = 3' })
  })

  it('asks once for two files, puts both back, and Cmd+Z in each tab brings that file back', async () => {
    localStorage.setItem(TWO_DRAFT_KEYS['solution.ts'], 'const mine = 1')
    localStorage.setItem(TWO_DRAFT_KEYS['words.ts'], 'const word = 2')
    await padWithEditor(madeUpTypes1)
    // An edit to each just before the Reset, which the undo must not take back as well.
    await openEditorTab('words.ts')
    await userEvent.keyboard('{End}2')
    await openEditorTab('solution.ts')
    await userEvent.keyboard('{End}1')
    const mine = { 'solution.ts': 'const mine = 11', 'words.ts': 'const word = 22' }
    const mineSaved = {
      [TWO_DRAFT_KEYS['solution.ts']]: mine['solution.ts'],
      [TWO_DRAFT_KEYS['words.ts']]: mine['words.ts'],
    }

    await resetButton().click()
    expect(dialog().element().textContent).toContain('every file')
    await answer('Cancel').click()
    expect(await textOfBoth()).toEqual(mine)
    expect({ ...localStorage }).toEqual(mineSaved)

    await resetButton().click()
    await answer('Reset').click()
    await expect.element(dialog()).not.toBeInTheDocument()
    expect({ ...localStorage }).toEqual({})
    expect(await textOfBoth()).toEqual(madeUpTypes1.starter)

    await userEvent.keyboard(UNDO)
    expect({ ...localStorage }).toEqual({ [TWO_DRAFT_KEYS['solution.ts']]: mine['solution.ts'] })
    await openEditorTab('words.ts')
    expect(editorText()).toBe(madeUpTypes1.starter['words.ts'])
    await userEvent.keyboard(UNDO)

    expect(await textOfBoth()).toEqual(mine)
    expect({ ...localStorage }).toEqual(mineSaved)
  })

  it('is undone with the cursor back where it was, in the open file and in another', async () => {
    const lines = 'one\ntwo\nthree\nfour\n'
    localStorage.setItem(TWO_DRAFT_KEYS['solution.ts'], lines)
    localStorage.setItem(TWO_DRAFT_KEYS['words.ts'], lines)
    await padWithEditor(madeUpTypes1)
    await openEditorTab('words.ts')
    mountedEditor().setPosition({ lineNumber: 3, column: 2 })
    await openEditorTab('solution.ts')
    mountedEditor().setPosition({ lineNumber: 2, column: 3 })
    await resetButton().click()
    await answer('Reset').click()

    await userEvent.keyboard(UNDO)
    expect(editorText()).toBe(lines)
    expect(mountedEditor().getPosition()).toMatchObject({ lineNumber: 2, column: 3 })
    await openEditorTab('words.ts')
    await userEvent.keyboard(UNDO)

    expect(editorText()).toBe(lines)
    expect(mountedEditor().getPosition()).toMatchObject({ lineNumber: 3, column: 2 })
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
    await clickFirstLine()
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

  it('keeps the notice while one file is not saved, though another is', async () => {
    await padWithEditor(madeUpTypes1)
    // Really full, as above.
    mountedEditor().setValue('x'.repeat(5 * 1024 * 1024 + 1))
    await expect.element(notice()).toBeVisible()

    await openEditorTab('words.ts')
    mountedEditor().setValue('const word = 2')

    expect(localStorage.getItem(TWO_DRAFT_KEYS['words.ts'])).toBe('const word = 2')
    // Rendered first, so that a notice about to go has gone.
    renderPad()
    expect(notice().query()).not.toBeNull()
    await openEditorTab('solution.ts')
    mountedEditor().setValue('short again')
    await expect.element(notice()).not.toBeInTheDocument()
  })

  it('keeps and opens an old draft that is too big to copy, until a Reset removes it', async () => {
    // Really full: the old draft fits, and a copy of it beside it does not.
    const big = 'x'.repeat(3 * 1024 * 1024)
    localStorage.setItem(OLD_DRAFT_KEY, big)

    await padWithEditor()

    await expect.element(notice()).toBeVisible()
    // Compared outside `toBe`, which would print all 3 MiB if they differed.
    expect(editorText() === big).toBe(true)
    expect(oldDraft() === big).toBe(true)
    expect(savedDraft()).toBeNull()

    await resetButton().click()
    await answer('Reset').click()

    // Otherwise it would be back in the editor the next time the pad opened.
    expect(oldDraft()).toBeNull()
    await expect.element(notice()).not.toBeInTheDocument()
  })
})
