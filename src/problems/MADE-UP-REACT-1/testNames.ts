/**
 * The names of MADE-UP-REACT-1's hidden tests, in order. Only tests import this.
 * `MADE-UP-REACT-1.browser.test.ts` holds it to the plan a real Run reports.
 */
export const TEST_NAMES = [
  'the heading names the parrot',
  'Tab goes from `Word` to `How`, and each keeps what is typed in it',
  'a click on `Teach` makes the parrot say the lesson a second later',
  'Enter teaches the parrot too',
  'each press of Escape startles the parrot once',
] as const

export type TestName = (typeof TEST_NAMES)[number]
