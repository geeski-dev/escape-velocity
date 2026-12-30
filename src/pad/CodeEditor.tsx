import { useState } from 'react'
import Editor, { type OnMount } from '@monaco-editor/react'
import './monaco'
import { ResetButton } from './ResetButton'

/** Suggestions and hover information are on by default. */
const OPTIONS = {
  ariaLabel: 'Code',
  fontFamily: 'var(--font-code)',
  minimap: { enabled: false },
  // Lets a wide hover box or suggestion list reach past the editor's edge, not be cut off by it.
  fixedOverflowWidgets: true,
}

type MonacoEditor = Parameters<OnMount>[0]

interface CodeEditorProps {
  /** The code the editor opens with. A later change to this prop does nothing. */
  initialCode: string
  /** Called with every edit, a reset included. */
  onChange: (code: string) => void
  /** What "Reset to starter" puts in the editor. */
  starter: string
  /** Called after a reset has replaced the code, so after its `onChange`. */
  onReset: () => void
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/** The pad's editor: one file, `solution.ts`. */
export function CodeEditor({
  initialCode,
  onChange,
  starter,
  onReset,
  className = '',
}: CodeEditorProps) {
  /** Null until Monaco has loaded. */
  const [editor, setEditor] = useState<MonacoEditor | null>(null)

  function reset() {
    const wholeFile = editor?.getModel()?.getFullModelRange()
    if (!editor || !wholeFile) return
    // An edit and not `setValue`, which would clear the undo history. The stops on each side
    // make it one undo step of its own, apart from what was typed before and after.
    editor.pushUndoStop()
    editor.executeEdits('reset', [{ range: wholeFile, text: starter }])
    editor.pushUndoStop()
    onReset()
    // So that Cmd+Z works at once.
    editor.focus()
  }

  return (
    <section
      aria-label="solution.ts"
      className={`flex min-h-0 flex-col rounded border border-border bg-panel ${className}`}
    >
      <div className="flex items-center justify-between gap-3 border-b border-border px-3 py-2">
        <h2 className="font-code text-xs text-muted">solution.ts</h2>
        <ResetButton disabled={editor === null} onConfirm={reset} />
      </div>
      <div className="min-h-0 flex-1 overflow-auto">
        <Editor
          defaultPath="file:///solution.ts"
          defaultLanguage="typescript"
          defaultValue={initialCode}
          theme="vs-dark"
          options={OPTIONS}
          onMount={(mounted) => setEditor(mounted)}
          onChange={(code) => onChange(code ?? '')}
        />
      </div>
    </section>
  )
}
