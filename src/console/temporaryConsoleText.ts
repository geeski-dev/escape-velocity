/** Stands in for a value that has no text form. */
export const UNPRINTABLE = '[unprintable value]'

/**
 * Temporary console formatting, used until the console entry text module lands
 * (spec: "Console entry text", ticket 13).
 *
 * Strings and numbers as they are, other values as JSON, and `String(value)`
 * for anything JSON can't handle. Never throws.
 */
export function temporaryConsoleText(value: unknown): string {
  if (typeof value === 'string') return value
  if (typeof value === 'number') return String(value)
  try {
    // JSON.stringify returns undefined, despite its type, for `undefined`,
    // functions and symbols.
    const json: string | undefined = JSON.stringify(value)
    if (json !== undefined) return json
  } catch {
    // Circular references and bigints throw; fall through to String().
  }
  try {
    return String(value)
  } catch {
    return UNPRINTABLE
  }
}
