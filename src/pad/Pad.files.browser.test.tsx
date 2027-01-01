import { describe, expect, it } from 'vitest'
import { userEvent } from 'vitest/browser'
import { madeUpReact1 } from '../problems/MADE-UP-REACT-1/problem'
import referenceApp from '../problems/MADE-UP-REACT-1/reference/App.tsx?raw'
import referencePerch from '../problems/MADE-UP-REACT-1/reference/Perch.tsx?raw'
import referenceTeachForm from '../problems/MADE-UP-REACT-1/reference/TeachForm.tsx?raw'
import { madeUpTypes1 } from '../problems/MADE-UP-TYPES-1/problem'
import referenceCheer from '../problems/MADE-UP-TYPES-1/reference/solution.ts?raw'
import referenceWords from '../problems/MADE-UP-TYPES-1/reference/words.ts?raw'
import { MADE_UP_ORBIT } from '../problems/madeUpManifests'
import { pollRun } from '../runner/testHelpers'
import { monaco } from './monaco'
import {
  clickFirstLine,
  consoleLines,
  editorPanel,
  editorTabs,
  editorText,
  filesPanel,
  mountedEditor,
  openEditorTab,
  openTab,
  padWithEditor,
  press,
  runButton,
  setUpPadTests,
  testRows,
  UNDO,
  unmountPad,
} from './testHelpers'

// A problem's files in the pad: a tab each in the editor, with its own text and undo history, and
// the list of them in the side panel's Files tab.
// MADE-UP-TYPES-1 has two files, `solution.ts` and `words.ts`, and the first imports the second.

setUpPadTests()

const { starter } = madeUpTypes1

/** Its files as the reference solution has them. */
const REFERENCE = { 'solution.ts': referenceCheer, 'words.ts': referenceWords }

/** Saves a draft of each of a problem's files, for the next pad to open with. */
function saveDrafts(drafts: Record<string, string>, problemId = 'MADE-UP-TYPES-1') {
  for (const [file, code] of Object.entries(drafts)) {
    localStorage.setItem(`escape-velocity:draft:${problemId}/${file}`, code)
  }
}

/** A model's path without the folder that the pad gives its files. */
const fileOf = (uri: monaco.Uri) => uri.path.replace(/^\/pad-\d+\//, '')

/** The file and line of every type error the editor underlines. */
const underlined = () =>
  monaco.editor
    .getModelMarkers({})
    .filter(({ severity }) => severity === monaco.MarkerSeverity.Error)
    .map(({ resource, startLineNumber }) => [fileOf(resource), startLineNumber])

// First in the file, because the first pad of a page is a case of its own: only later ones find
// Monaco's TypeScript worker already running.
describe('an import of one file from another', () => {
  // The second line is wrong only for an editor that has found `loud` and knows what it returns.
  // So its error shows that Monaco has checked the file, and that the import above it is fine.
  const WRONG_TYPE = `import { loud } from './words'\nexport const word: number = loud('go')\n`

  it('is found, in the first pad and in one opened after it', async () => {
    saveDrafts({ 'solution.ts': WRONG_TYPE, 'words.ts': referenceWords })
    await padWithEditor(madeUpTypes1)
    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 2]])

    unmountPad()
    await padWithEditor(madeUpTypes1)

    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 2]])
  })

  it('is checked again after an edit to the other file', async () => {
    saveDrafts({ 'solution.ts': WRONG_TYPE, 'words.ts': referenceWords })
    await padWithEditor(madeUpTypes1)
    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 2]])

    await openEditorTab('words.ts')
    mountedEditor().setValue('export const quiet = 1\n')
    await openEditorTab('solution.ts')

    // The import's own line now has the error, and the call of what it no longer finds has none.
    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 1]])
  })

  it('is the only way that one file sees another', async () => {
    // Neither file has an import or an export yet. The error in the second line shows that Monaco
    // has checked the file, and the first line has none though both files declare the name.
    saveDrafts({
      'solution.ts': `const word = 'go'\nconst wrong: number = 'go'\n`,
      'words.ts': `const word = 'stop'\n`,
    })

    await padWithEditor(madeUpTypes1)

    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 2]])
  })

  it('gives Monaco the files on the list and no other, so never a hidden one', async () => {
    await padWithEditor(madeUpTypes1)

    const files = monaco.editor.getModels().map(({ uri }) => fileOf(uri))
    expect(files).toEqual(['solution.ts', 'words.ts'])
  })
})

describe("a React problem's files", () => {
  // Without React's types the lines above it have errors too, and without csstype's it has none. So
  // when it is the only line with an error, Monaco has checked the file and has both.
  const WRONG_STYLE = `export const Wrong = () => <p style={{ position: 'sideways' }} />\n`

  const withWrongStyle = Object.fromEntries(
    Object.entries({
      'App.tsx': referenceApp,
      'Perch.tsx': referencePerch,
      'TeachForm.tsx': referenceTeachForm,
    }).map(([file, code]) => [file, `${code}${WRONG_STYLE}`]),
  )

  /** The line that `WRONG_STYLE` is on in a file. */
  const wrongLine = (file: string) => withWrongStyle[file].split('\n').length - 1

  it('show no false error, whichever is open', async () => {
    saveDrafts(withWrongStyle, 'MADE-UP-REACT-1')
    await padWithEditor(madeUpReact1)

    for (const file of madeUpReact1.manifest.files) {
      await openEditorTab(file)
      await expect.poll(underlined, { timeout: 5000 }).toEqual([[file, wrongLine(file)]])
    }
  })

  it("leave no React types behind for a `ts` problem's, even after a look at one", async () => {
    saveDrafts(withWrongStyle, 'MADE-UP-REACT-1')
    await padWithEditor(madeUpReact1)
    await expect.poll(underlined, { timeout: 5000 }).toEqual([['App.tsx', wrongLine('App.tsx')]])
    // Peek Definition on `useState`, in the first line. Monaco makes a model of the type file it
    // shows, which stays when the pad goes.
    mountedEditor().setPosition({ lineNumber: 1, column: 'import { use'.length })
    mountedEditor().trigger('test', 'editor.action.peekDefinition', null)
    await expect
      .poll(() => monaco.editor.getModels().map(({ uri }) => uri.path), { timeout: 5000 })
      .toContain('/node_modules/@types/react/index.d.ts')

    unmountPad()
    saveDrafts({ 'solution.ts': `import { useState } from 'react'\nexport const state = useState\n` })
    await padWithEditor(madeUpTypes1)

    await expect.poll(underlined, { timeout: 5000 }).toEqual([['solution.ts', 1]])
  })
})

describe('the editor tabs', () => {
  it("are the problem's files, in the files list's order, open on the first, with no close button", async () => {
    await padWithEditor(madeUpTypes1)

    expect(editorTabs()).toEqual([
      { file: 'solution.ts', open: true },
      { file: 'words.ts', open: false },
    ])
    expect(editorText()).toBe(starter['solution.ts'])
    const buttons = editorPanel().getByRole('button').elements()
    expect(buttons.map((button) => button.textContent)).toEqual(['Reset to starter'])
  })

  it('are one tab for a problem with one file', async () => {
    await padWithEditor()

    expect(editorTabs()).toEqual([{ file: 'solution.ts', open: true }])
  })

  it('show the file that is clicked, ready to type in, as TypeScript', async () => {
    await padWithEditor(madeUpTypes1)

    await openEditorTab('words.ts')

    expect(editorTabs()).toEqual([
      { file: 'solution.ts', open: false },
      { file: 'words.ts', open: true },
    ])
    expect(editorText()).toBe(starter['words.ts'])
    expect(mountedEditor().getModel()!.getLanguageId()).toBe('typescript')
    await userEvent.keyboard('a')
    expect(editorText()).toBe(`a${starter['words.ts']}`)
  })
})

describe('the arrow keys on the editor tabs', () => {
  it('switch the file and stay on the tabs, so that the next one switches again', async () => {
    await padWithEditor(madeUpTypes1)
    ;(editorPanel().getByRole('tab', { selected: true }).element() as HTMLElement).focus()

    await userEvent.keyboard('{ArrowRight}')
    expect(editorText()).toBe(starter['words.ts'])
    await userEvent.keyboard('{ArrowRight}')

    expect(editorText()).toBe(starter['solution.ts'])
    expect(document.activeElement).toBe(
      editorPanel().getByRole('tab', { name: 'solution.ts' }).element(),
    )
  })
})

describe('the Files tab', () => {
  const listed = () =>
    filesPanel()
      .getByRole('listitem')
      .elements()
      .map((item) => item.textContent)

  it('lists the same files in the same order, marks the open one, and has only them to press', async () => {
    await padWithEditor(madeUpTypes1)
    openTab('Files')

    expect(listed()).toEqual(['solution.ts', 'words.ts'])
    const buttons = filesPanel().getByRole('button').elements()
    // One for each file and no other, so none that renames or deletes one.
    expect(
      buttons.map((button) => [button.textContent, button.getAttribute('aria-current')]),
    ).toEqual([
      ['solution.ts', 'true'],
      ['words.ts', null],
    ])
  })

  it('opens the editor tab of the file that is clicked, ready to type in', async () => {
    await padWithEditor(madeUpTypes1)
    openTab('Files')

    await filesPanel().getByRole('button', { name: 'words.ts' }).click()

    expect(editorTabs()).toEqual([
      { file: 'solution.ts', open: false },
      { file: 'words.ts', open: true },
    ])
    await expect
      .element(filesPanel().getByRole('button', { name: 'words.ts' }))
      .toHaveAttribute('aria-current', 'true')
    await userEvent.keyboard('a')
    expect(editorText()).toBe(`a${starter['words.ts']}`)
  })
})

describe('each file', () => {
  it('keeps the place of its cursor while another is open', async () => {
    await padWithEditor(madeUpTypes1)
    await clickFirstLine()
    await userEvent.keyboard('{Home}{ArrowDown}{ArrowDown}{End}')
    const place = mountedEditor().getPosition()!
    expect(place.lineNumber).toBe(3)

    await openEditorTab('words.ts')
    expect(mountedEditor().getPosition()).toMatchObject({ lineNumber: 1, column: 1 })
    await openEditorTab('solution.ts')

    expect(mountedEditor().getPosition()).toEqual(place)
  })

  it('has an undo history of its own', async () => {
    await padWithEditor(madeUpTypes1)
    await clickFirstLine()
    await userEvent.keyboard('{Home}a')
    await openEditorTab('words.ts')
    await userEvent.keyboard('b')

    await userEvent.keyboard(UNDO)
    // Nothing is left to undo in this file, so a second one must not reach the other.
    await userEvent.keyboard(UNDO)

    expect(editorText()).toBe(starter['words.ts'])
    await openEditorTab('solution.ts')
    expect(editorText()).toBe(`a${starter['solution.ts']}`)
    await userEvent.keyboard(UNDO)
    expect(editorText()).toBe(starter['solution.ts'])
  })
})

describe('a file', () => {
  it('is in the language its extension names', async () => {
    // MADE UP FOR TESTS. Not a problem. Monaco has no CSS until ticket 46, so shows it as text.
    const files = { 'solution.ts': '', 'Card.tsx': '', 'Card.css': '' }
    await padWithEditor({
      manifest: { ...MADE_UP_ORBIT, id: 'MADE-UP-LANGUAGES', files: Object.keys(files) },
      starter: files,
      hiddenTestSource: '',
    })

    const languages = monaco.editor.getModels().map((model) => model.getLanguageId())
    expect(languages).toEqual(['typescript', 'typescript', 'plaintext'])
  })
})

describe('a Run', () => {
  it('runs the current text of every file, whichever is open', async () => {
    await padWithEditor(madeUpTypes1)
    await expect.element(runButton()).toBeEnabled()
    for (const [file, code] of Object.entries(REFERENCE)) {
      await openEditorTab(file)
      mountedEditor().setValue(`${code}\nconsole.log('from ${file}')\n`)
    }

    press('Run')

    await pollRun(() => testRows().map(([, result]) => result)).toEqual(Array(6).fill('passed'))
    expect(consoleLines().sort()).toEqual(['from solution.ts', 'from words.ts'])
  })
})
