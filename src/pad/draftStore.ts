/**
 * The user's drafts, kept in the browser's storage, one key per file of a problem.
 *
 * Storage can be full, or blocked, when even reaching `localStorage` throws. Nothing here
 * throws: each function says whether storage worked.
 */
import type { FileTexts } from '../runner/runner'
import { migrateOldDraft, type OpenedDrafts } from './draftMigration'

const keyOf = (problemId: string, fileName: string) =>
  `escape-velocity:draft:${problemId}/${fileName}`

/** Where a problem's one draft was kept before each file had its own. */
const oldKeyOf = (problemId: string) => `escape-velocity:draft:${problemId}`

/** A draft saved before each file had its own moves to the first of the problem's files. */
export function readDrafts(problemId: string, fileNames: readonly string[]): OpenedDrafts {
  try {
    const drafts: FileTexts = {}
    for (const name of fileNames) {
      const code = localStorage.getItem(keyOf(problemId, name))
      if (code !== null) drafts[name] = code
    }
    const oldKey = oldKeyOf(problemId)
    const oldDraftFile = fileNames[0]
    return migrateOldDraft(
      { oldDraft: localStorage.getItem(oldKey), drafts, oldDraftFile },
      {
        saveCopy: (code) => saveDraft(problemId, oldDraftFile, code),
        removeOld: () => succeeds(() => localStorage.removeItem(oldKey)),
      },
    )
  } catch {
    return { worked: false, drafts: {} }
  }
}

/** Returns whether the draft was saved. When it was not, an older draft may still be there. */
export function saveDraft(problemId: string, fileName: string, code: string): boolean {
  return succeeds(() => localStorage.setItem(keyOf(problemId, fileName), code))
}

/** Returns whether the drafts of all the problem's files are gone. */
export function removeDrafts(problemId: string, fileNames: readonly string[]): boolean {
  return succeeds(() => {
    for (const name of fileNames) localStorage.removeItem(keyOf(problemId, name))
    // Still there when it could not be copied. Left behind, it would open again next time.
    localStorage.removeItem(oldKeyOf(problemId))
  })
}

/** Makes the change, and returns whether it went through without throwing. */
function succeeds(change: () => void) {
  try {
    change()
    return true
  } catch {
    return false
  }
}
