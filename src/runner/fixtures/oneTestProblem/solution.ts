/** Calls back with the text, one hour from now. */
export function remind(text: string, callback: (text: string) => void): void {
  setTimeout(() => callback(text), 3_600_000)
}
