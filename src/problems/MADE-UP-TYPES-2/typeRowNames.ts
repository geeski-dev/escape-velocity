/**
 * The names of MADE-UP-TYPES-2's type rows, in order. Only tests import this.
 * `MADE-UP-TYPES-2.test.ts` holds it to the rows a real check gives.
 */
export const TYPE_ROW_NAMES = [
  'Types check',
  'A kettle is red or blue',
  'A kettle holds a number of litres',
  'A kettle can have a name, or none',
] as const

export type TypeRowName = (typeof TYPE_ROW_NAMES)[number]
