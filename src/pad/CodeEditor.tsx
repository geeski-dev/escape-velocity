import Editor from '@monaco-editor/react'
import './monaco'
import { Panel } from './Panel'

/** Suggestions and hover information are on by default. */
const OPTIONS = {
  ariaLabel: 'Code',
  fontFamily: 'var(--font-code)',
  minimap: { enabled: false },
  // Lets a wide hover box or suggestion list reach past the editor's edge, not be cut off by it.
  fixedOverflowWidgets: true,
}

interface CodeEditorProps {
  /** The code the editor opens with. A later change to this prop does nothing. */
  initialCode: string
  onChange: (code: string) => void
  /** Where the pad's layout puts the panel, and how big. */
  className?: string
}

/** The pad's editor: one file, `solution.ts`. */
export function CodeEditor({ initialCode, onChange, className }: CodeEditorProps) {
  return (
    <Panel title="solution.ts" isFileName className={className}>
      <Editor
        defaultPath="file:///solution.ts"
        defaultLanguage="typescript"
        defaultValue={initialCode}
        theme="vs-dark"
        options={OPTIONS}
        onChange={(code) => onChange(code ?? '')}
      />
    </Panel>
  )
}
