/**
 * The rule for moving an old draft: one saved before drafts were kept per file, under the
 * problem's ID alone (DECISIONS.md D16). It reaches no storage of its own; the draft store
 * hands it what is stored and how to change it.
 */
import type { FileTexts } from '../runner/runner'

/** What the pad opens with. */
export interface OpenedDrafts {
  /** Whether storage worked: every read, and every change a migration made. */
  worked: boolean
  /** The draft, which may be empty, of each file that has one. */
  drafts: FileTexts
}

interface StoredDrafts {
  /** The problem's old draft, which may be empty, or null when it has none. */
  oldDraft: string | null
  /** The drafts its files already have. */
  drafts: FileTexts
  /** The file the old draft becomes. Problems had only one when old drafts were saved. */
  oldDraftFile: string
}

/** How to change what is stored. Each returns whether it went through. */
interface StorageChanges {
  saveCopy: (code: string) => boolean
  removeOld: () => boolean
}

/**
 * Moves the old draft to its file, unless a file has a draft already: those are newer. The old
 * one is removed only once its copy is saved. Returns the drafts to open, which hold the old
 * draft's code even when the copy failed, and whether every change went through.
 */
export function migrateOldDraft(
  { oldDraft, drafts, oldDraftFile }: StoredDrafts,
  { saveCopy, removeOld }: StorageChanges,
): OpenedDrafts {
  if (oldDraft === null || Object.keys(drafts).length > 0) return { worked: true, drafts }
  return { worked: saveCopy(oldDraft) && removeOld(), drafts: { [oldDraftFile]: oldDraft } }
}
