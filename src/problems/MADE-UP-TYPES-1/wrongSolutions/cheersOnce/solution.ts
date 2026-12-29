// It imports nothing: `tsc` would look for `./words` in this folder, which holds only what changes.
type Loud<Word extends string> = `${Uppercase<Word>}!`

export function cheer<Word extends string>(word: Word): `${Loud<Word>} ${Loud<Word>}` {
  return `${word.toUpperCase()}!` as `${Loud<Word>} ${Loud<Word>}`
}
