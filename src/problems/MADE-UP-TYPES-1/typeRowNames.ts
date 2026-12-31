/**
 * The names of MADE-UP-TYPES-1's type rows, in order. Only tests import this.
 * `MADE-UP-TYPES-1.test.ts` holds it to the rows a real check gives.
 */
export const TYPE_ROW_NAMES = [
  'Types check',
  '`Loud` is the word in capitals, then an exclamation mark',
  "`cheer()`'s type is the very words it says",
] as const

export type TypeRowName = (typeof TYPE_ROW_NAMES)[number]
