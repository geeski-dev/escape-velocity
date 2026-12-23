/** The parts of a key press the Run shortcut depends on. A `KeyboardEvent` is one. */
export type KeyPress = Pick<
  KeyboardEvent,
  'key' | 'metaKey' | 'ctrlKey' | 'shiftKey' | 'altKey' | 'repeat'
>

/**
 * What a key press is to the Run shortcut, Cmd+Enter or Ctrl+Enter with no other modifier:
 * - `'run'`: the shortcut, pressed.
 * - `'held'`: the shortcut repeating because the keys are held down. It starts nothing, but it
 *   is still the pad's key press and not the editor's or a focused button's.
 * - `null`: some other key.
 */
export function runShortcut(press: KeyPress): 'run' | 'held' | null {
  const isShortcut =
    press.key === 'Enter' && (press.metaKey || press.ctrlKey) && !press.shiftKey && !press.altKey
  if (!isShortcut) return null
  return press.repeat ? 'held' : 'run'
}
