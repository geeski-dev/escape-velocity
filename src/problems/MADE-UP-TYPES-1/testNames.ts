/**
 * The names of MADE-UP-TYPES-1's hidden tests, in order. Only tests import this.
 * `MADE-UP-TYPES-1.browser.test.ts` holds it to the plan a real Run reports.
 */
export const TEST_NAMES = [
  '`loud()` puts the word in capitals',
  '`loud()` ends the word with one exclamation mark',
  '`cheer()` says the loud word twice, with a space between',
] as const

export type TestName = (typeof TEST_NAMES)[number]
