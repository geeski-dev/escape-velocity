import { useEffect, useEffectEvent, useId, useRef, useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import type { FileTexts } from '../runner/runner'
import { createFileModels } from './fileModels'
import { ResetButton } from './ResetButton'
import { TabList } from './TabList'

/** Suggestions and hover information are on by default. */
const OPTIONS = {
  ariaLabel: 'Code',
  fontFamily: 'var(--font-code)',
  minimap: { enabled: false },
  // Lets a wide hover box or suggestion list reach past the editor's edge, not be cut off by it.
  fixedOverflowWidgets: true,
}

type MonacoEditor = Parameters<OnMount>[0]
type ViewState = ReturnType<MonacoEditor['saveViewState']>

interface CodeEditorProps {
  /** The files, in the order of their tabs. */
  fileNames: readonly string[]
  /** The code each file opens with. A later change to this prop does nothing. */
  initialCode: FileTexts
  /** The file the editor shows. */
  openFile: string
  onOpenFile: (fileName: string) => void
  /** Called with every edit to any of the files, a reset included. */
  onChange: (fileName: string, code: string) => void
  /** What "Reset to starter" puts in each file. */
  starter: FileTexts
  /** Called after a reset has replaced the code, so after its calls of `onChange`. */
  onReset: () => void
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/** The pad's editor: a tab for each of the problem's files, always there, and the open one's code. */
export function CodeEditor({
  fileNames,
  initialCode,
  openFile,
  onOpenFile,
  onChange,
  starter,
  onReset,
  className = '',
}: CodeEditorProps) {
  /** Null until Monaco has loaded. */
  const [editor, setEditor] = useState<MonacoEditor | null>(null)
  const [models] = useState(createFileModels)
  const contentId = useId()

  const hearEdit = useEffectEvent(onChange)
  const openInitialCode = useEffectEvent(() =>
    models.open(initialCode, (fileName, code) => hearEdit(fileName, code)),
  )
  // Monaco's React wrapper makes its editor later than this, so it finds the first file's model.
  useEffect(() => openInitialCode(), [])

  /** Where the cursor and the scroll were in each file when the editor last left it. */
  const viewStates = useRef(new Map<string, ViewState>())
  useEffect(() => {
    if (!editor) return
    const views = viewStates.current
    editor.setModel(models.modelOf(openFile))
    editor.restoreViewState(views.get(openFile) ?? null)
    return () => void views.set(openFile, editor.saveViewState())
  }, [editor, models, openFile])

  function reset() {
    models.replaceCode(starter)
    onReset()
    // So that Cmd+Z works at once.
    editor?.focus()
  }

  return (
    <section
      aria-label="Editor"
      className={`flex min-h-0 flex-col rounded border border-border bg-panel ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-3">
        {/* For a screen reader's list of headings. */}
        <h2 className="sr-only">Editor</h2>
        <TabList
          name="Editor"
          tabs={fileNames.map((title) => ({ title, contentId }))}
          openTab={openFile}
          onOpenTab={onOpenFile}
          // So that the next key goes to the file, Cmd+Z included.
          onPress={() => editor?.focus()}
          titleClassName="font-code"
          className="min-w-0 overflow-x-auto"
        />
        <ResetButton disabled={editor === null} fileCount={fileNames.length} onConfirm={reset} />
      </div>
      <div
        id={contentId}
        role="tabpanel"
        aria-label={openFile}
        className="min-h-0 flex-1 overflow-auto"
      >
        <Editor
          defaultPath={models.pathOf(fileNames[0])}
          theme="vs-dark"
          options={OPTIONS}
          onMount={(mounted) => setEditor(mounted)}
        />
      </div>
    </section>
  )
}
