/**
 * Monaco, bundled with the app. Import it from here: the editor's React wrapper loads its own
 * copy from a CDN unless `loader.config` has run first.
 */
import { loader } from '@monaco-editor/react'
import * as monaco from 'monaco-editor/editor'
import EditorWorker from 'monaco-editor/editor/editor.worker?worker'
import 'monaco-editor/features/register.all'
import 'monaco-editor/languages/definitions/typescript/register'
import {
  getTypeScriptWorker,
  typescriptDefaults,
} from 'monaco-editor/languages/features/typescript/register'
import TypeScriptWorker from 'monaco-editor/languages/features/typescript/ts.worker?worker'

self.MonacoEnvironment = {
  getWorker: (_, label) => (label === 'typescript' ? new TypeScriptWorker() : new EditorWorker()),
}

/** TypeScript's `ModuleDetectionKind.Force`, which Monaco has no name for. */
const EVERY_FILE_IS_A_MODULE = 3

typescriptDefaults.setCompilerOptions({
  ...typescriptDefaults.getCompilerOptions(),
  strict: true,
  // Without it, files with no import or export share one scope, and a name in two of them clashes.
  moduleDetection: EVERY_FILE_IS_A_MODULE,
})

// A file is checked when the editor shows it, not only when it changes, because an edit to another
// file may have changed what its imports are.
typescriptDefaults.setDiagnosticsOptions({
  ...typescriptDefaults.getDiagnosticsOptions(),
  onlyVisible: true,
})

// Monaco tells its TypeScript worker of a model only when it asks about that one, and an import of
// any other isn't found. This has the worker told of every model there is when it starts.
typescriptDefaults.setEagerModelSync(true)

type SyncToWorker = Awaited<ReturnType<typeof getTypeScriptWorker>>

/** Tells the worker of the models it is given. Null until the first TypeScript model has made Monaco load its TypeScript support. */
let syncToWorker: SyncToWorker | null = null

function keepSyncToWorker() {
  getTypeScriptWorker().then(
    (loaded) => {
      syncToWorker = loaded
    },
    // Refused while the support has loaded and is not set up yet, which comes right after.
    () => setTimeout(keepSyncToWorker),
  )
}
monaco.languages.onLanguage('typescript', keepSyncToWorker)

/**
 * Tells the TypeScript worker of models made after it started. Call it before an editor shows any
 * of them: the worker hears of things in order, so it then knows them all when it checks that one.
 */
export function shareWithTypeScript(uris: monaco.Uri[]) {
  // With no worker yet there is nothing to do: it hears of these models as it starts.
  void syncToWorker?.(...uris)
}

loader.config({ monaco })

export { monaco }
