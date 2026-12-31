/**
 * The name of MADE-UP-TYPES-2's one hidden test. Only tests import this.
 * `MADE-UP-TYPES-2.browser.test.ts` holds it to the plan a real Run reports.
 */
export const TEST_NAMES = ['Your file loads'] as const

export type TestName = (typeof TEST_NAMES)[number]
