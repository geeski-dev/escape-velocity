import {
  useEffect,
  useEffectEvent,
  useId,
  useImperativeHandle,
  useRef,
  useState,
  type Ref,
} from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import type { FileTexts, Stack } from '../runner/runner'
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

/** Where the user was in a file: its cursor and scroll, and the cursor in the form an undo takes. */
interface Place {
  view: ReturnType<MonacoEditor['saveViewState']>
  selections: ReturnType<MonacoEditor['getSelections']>
}

export interface CodeEditorHandle {
  /** Puts the focus in the open file. Before Monaco has loaded it does nothing. */
  focus: () => void
}

interface CodeEditorProps {
  ref?: Ref<CodeEditorHandle>
  /** The files, in the order of their tabs. */
  fileNames: readonly string[]
  /** What the problem is written in. Read once, when the editor mounts. */
  stack: Stack
  /** The code each file opens with: its latest. Called when the files open, and not on a render. */
  readCode: () => FileTexts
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
  ref,
  fileNames,
  stack,
  readCode,
  openFile,
  onOpenFile,
  onChange,
  starter,
  onReset,
  className = '',
}: CodeEditorProps) {
  /** Null until Monaco has loaded. */
  const [editor, setEditor] = useState<MonacoEditor | null>(null)
  const [models] = useState(() => createFileModels(stack))
  const contentId = useId()
  useImperativeHandle(ref, () => ({ focus: () => editor?.focus() }), [editor])

  const hearEdit = useEffectEvent(onChange)
  const openFiles = useEffectEvent(() =>
    models.open(readCode(), (fileName, code) => hearEdit(fileName, code)),
  )
  // Monaco's React wrapper makes its editor later than this, so it finds the first file's model.
  // A hot reload under `pnpm dev` runs it again, which is why it reads the latest code.
  useEffect(() => openFiles(), [])

  /** Where the user was in each file when the editor last left it. */
  const places = useRef(new Map<string, Place>())
  useEffect(() => {
    if (!editor) return
    const left = places.current
    editor.setModel(models.modelOf(openFile))
    editor.restoreViewState(left.get(openFile)?.view ?? null)
    return () => {
      left.set(openFile, { view: editor.saveViewState(), selections: editor.getSelections() })
    }
  }, [editor, models, openFile])

  function reset() {
    models.replaceCode(starter, (fileName) =>
      fileName === openFile
        ? (editor?.getSelections() ?? null)
        : (places.current.get(fileName)?.selections ?? null),
    )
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
