/**
 * Monaco, bundled with the app. Import it from here: the editor's React wrapper loads its own
 * copy from a CDN unless `loader.config` has run first.
 */
import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import 'monaco-editor/features/register.all'
import 'monaco-editor/languages/definitions/typescript/register'
import { typescriptDefaults } from 'monaco-editor/languages/features/typescript/register'
import TypeScriptWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker'
import { MONACO_TYPE_OPTIONS } from './monacoTypeOptions'

self.MonacoEnvironment = {
  getWorker: (_, label) => (label === 'typescript' ? new TypeScriptWorker() : new EditorWorker()),
}

typescriptDefaults.setCompilerOptions({
  ...typescriptDefaults.getCompilerOptions(),
  ...MONACO_TYPE_OPTIONS,
})

loader.config({ monaco })

export { monaco }
