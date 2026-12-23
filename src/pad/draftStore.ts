/**
 * The user's drafts, kept in the browser's storage, one key per problem ID.
 *
 * Storage can be full, or blocked, when even reaching `localStorage` throws. Nothing here
 * throws: each function says whether storage worked.
 */

const keyOf = (problemId: string) => `escape-velocity:draft:${problemId}`

/** `code` is the saved draft, which may be empty, or null when none could be read. */
export function readDraft(problemId: string): { worked: boolean; code: string | null } {
  try {
    return { worked: true, code: localStorage.getItem(keyOf(problemId)) }
  } catch {
    return { worked: false, code: null }
  }
}

/** Returns whether the draft was saved. When it was not, an older draft may still be there. */
export function saveDraft(problemId: string, code: string): boolean {
  return succeeds(() => localStorage.setItem(keyOf(problemId), code))
}

/** Returns whether the draft is gone. */
export function removeDraft(problemId: string): boolean {
  return succeeds(() => localStorage.removeItem(keyOf(problemId)))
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
