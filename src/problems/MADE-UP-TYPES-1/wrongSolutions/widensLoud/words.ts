export type Loud<Word extends string> = `${Uppercase<Word>}!`

export function loud(word: string): string {
  return `${word.toUpperCase()}!`
}
