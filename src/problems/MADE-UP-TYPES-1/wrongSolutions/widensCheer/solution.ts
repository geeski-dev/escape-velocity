// It imports nothing: `tsc` would look for `./words` in this folder, which holds only what changes.
export function cheer(word: string): string {
  return `${word.toUpperCase()}! ${word.toUpperCase()}!`
}
