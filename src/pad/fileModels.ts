/**
 * The problem's files as Monaco has them: a model each, which holds the file's text and its undo
 * history. They are all there whichever file the editor shows, so an import of one from another
 * is found. Of the problem's files Monaco gets only the user's, never a hidden one.
 */
import type { FileTexts, Stack } from '../runner/runner'
import { monaco, provideTypesFor, shareWithTypeScript } from './monaco'

export interface FileModels {
  /** The path that the editor finds a file's model by. */
  pathOf: (fileName: string) => string
  /** The file's model, or null while the files are not open. */
  modelOf: (fileName: string) => monaco.editor.ITextModel | null
  /**
   * Opens a model for each file, in the language its extension names. `onEdit` hears every edit,
   * a reset or an undo included, whether or not the editor shows the file. Returns what closes
   * them.
   */
  open: (files: FileTexts, onEdit: (fileName: string, code: string) => void) => () => void
  /**
   * Replaces each file's code with the text given for it, as one undo step in that file. The undo
   * puts the cursor back where `selectionsIn` says it was in the file, if it knows.
   */
  replaceCode: (
    files: FileTexts,
    selectionsIn: (fileName: string) => monaco.Selection[] | null,
  ) => void
}

let foldersMade = 0

/** The models of one pad's files, none of them open yet. `stack` is what the problem is written in. */
export function createFileModels(stack: Stack): FileModels {
  // A folder of their own. The TypeScript worker tells whether a file has changed by its path and
  // its version, and every new model starts at version 1. So a second pad's `solution.ts` at the
  // first one's path would be checked as the first one's code.
  foldersMade += 1
  const folder = `/pad-${foldersMade}`
  const uriOf = (fileName: string) =>
    monaco.Uri.from({ scheme: 'file', path: `${folder}/${fileName}` })
  const modelOf = (fileName: string) => monaco.editor.getModel(uriOf(fileName))

  return {
    pathOf: (fileName) => uriOf(fileName).toString(),
    modelOf,
    open(files, onEdit) {
      provideTypesFor(stack)
      const models = Object.entries(files).map(([fileName, code]) => {
        const model = monaco.editor.createModel(code, undefined, uriOf(fileName))
        model.onDidChangeContent(() => onEdit(fileName, model.getValue()))
        return model
      })
      shareWithTypeScript(models.map(({ uri }) => uri))
      return () => models.forEach((model) => model.dispose())
    },
    replaceCode(files, selectionsIn) {
      for (const [fileName, text] of Object.entries(files)) {
        const model = modelOf(fileName)
        // A file that has the text already gets no step, which would be an undo that does nothing.
        if (!model || model.getValue() === text) continue
        // An edit and not `setValue`, which would clear the undo history. The stops on each side
        // keep it apart from what was typed before and after.
        model.pushStackElement()
        const wholeFile = { range: model.getFullModelRange(), text }
        model.pushEditOperations(selectionsIn(fileName), [wholeFile], () => null)
        model.pushStackElement()
      }
    },
  }
}
