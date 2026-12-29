export type Loud<Word extends string> = `${Uppercase<Word>}!`

export function loud<Word extends string>(word: Word): Loud<Word> {
}
