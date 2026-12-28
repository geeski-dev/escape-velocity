import { describe, expect, it } from 'vitest'
import { migrateOldDraft } from './draftMigration'

/**
 * A stand-in for the browser's storage, holding one problem's drafts: the old one, and one
 * for each file. `fails` names the changes that don't go through.
 */
function storageWith(
  stored: { old: string | null; files: Record<string, string> },
  fails: { copy?: boolean; remove?: boolean } = {},
) {
  const migrate = () =>
    migrateOldDraft(
      { oldDraft: stored.old, drafts: stored.files, oldDraftFile: 'solution.ts' },
      {
        saveCopy: (code) => {
          if (fails.copy) return false
          stored.files = { ...stored.files, 'solution.ts': code }
          return true
        },
        removeOld: () => {
          if (fails.remove) return false
          stored.old = null
          return true
        },
      },
    )
  return { stored, migrate }
}

describe('the draft migration', () => {
  it.each([
    ['code', 'const mine = 1'],
    ['an empty draft', ''],
  ])('moves the old draft to the file: %s', (_, code) => {
    const { stored, migrate } = storageWith({ old: code, files: {} })

    expect(migrate()).toEqual({ worked: true, drafts: { 'solution.ts': code } })
    expect(stored).toEqual({ old: null, files: { 'solution.ts': code } })
  })

  it.each([
    ['code', { 'solution.ts': 'const newer = 2' }],
    ['an empty draft', { 'solution.ts': '' }],
    ['a draft of another file', { 'words.ts': 'const word = 3' }],
  ])('changes nothing when a file has a draft already: %s', (_, files) => {
    const { stored, migrate } = storageWith({ old: 'const mine = 1', files })

    expect(migrate()).toEqual({ worked: true, drafts: files })
    expect(stored).toEqual({ old: 'const mine = 1', files })
  })

  it('does nothing when there is no old draft', () => {
    const { stored, migrate } = storageWith({ old: null, files: {} })

    expect(migrate()).toEqual({ worked: true, drafts: {} })
    expect(stored).toEqual({ old: null, files: {} })
  })

  it('keeps the old draft when the copy could not be saved, and still opens it', () => {
    const { stored, migrate } = storageWith({ old: 'const mine = 1', files: {} }, { copy: true })

    expect(migrate()).toEqual({ worked: false, drafts: { 'solution.ts': 'const mine = 1' } })
    expect(stored).toEqual({ old: 'const mine = 1', files: {} })
  })

  it('says so when the old draft could not be removed', () => {
    const { migrate } = storageWith({ old: 'const mine = 1', files: {} }, { remove: true })

    expect(migrate()).toEqual({ worked: false, drafts: { 'solution.ts': 'const mine = 1' } })
  })
})
