import { describe, expect, it } from 'vitest'
import { runShortcut, type KeyPress } from './runShortcut'

/** Enter, pressed once with nothing held. */
const ENTER: KeyPress = {
  key: 'Enter',
  metaKey: false,
  ctrlKey: false,
  shiftKey: false,
  altKey: false,
  repeat: false,
}

const SHORTCUTS: [string, KeyPress][] = [
  ['Cmd+Enter', { ...ENTER, metaKey: true }],
  ['Ctrl+Enter', { ...ENTER, ctrlKey: true }],
]

describe('the Run shortcut', () => {
  it.each(SHORTCUTS)('%s starts a Run', (_, press) => {
    expect(runShortcut(press)).toBe('run')
  })

  it.each(SHORTCUTS)('%s with Shift or Alt also held is some other key', (_, press) => {
    expect(runShortcut({ ...press, shiftKey: true })).toBeNull()
    expect(runShortcut({ ...press, altKey: true })).toBeNull()
  })

  it.each(SHORTCUTS)('%s repeating while held down starts nothing', (_, press) => {
    expect(runShortcut({ ...press, repeat: true })).toBe('held')
  })

  it('is not Enter alone, nor another key with Cmd or Ctrl', () => {
    expect(runShortcut(ENTER)).toBeNull()
    expect(runShortcut({ ...ENTER, key: 's', metaKey: true })).toBeNull()
    expect(runShortcut({ ...ENTER, key: 's', ctrlKey: true })).toBeNull()
  })
})
