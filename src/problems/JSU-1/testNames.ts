/**
 * The names of JSU-1's hidden tests, in order. Only tests import this.
 * `JSU-1.browser.test.ts` holds it to the plan a real Run reports.
 */
export const TEST_NAMES = [
  'Trailing: fires once, `wait` ms after the last call of a burst',
  'Trailing: uses the latest arguments',
  'Trailing: keeps `this`',
  'Leading: fires only on the first call of each burst, with its arguments and `this`',
  'Leading and trailing: a single call fires once',
  '`cancel()` drops the pending call',
  "`flush()` runs the pending call now, and it doesn't fire again later",
  '`flush()` does nothing when nothing is pending',
] as const

export type TestName = (typeof TEST_NAMES)[number]
