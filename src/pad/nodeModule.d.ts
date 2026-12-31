/**
 * The one function of Node's `node:module` that `monacoTypeOptions.test.ts` uses. The app's
 * type-check has no Node types on purpose: nothing in `src` runs in Node but its tests.
 */
declare module 'node:module' {
  export function createRequire(from: string): (path: string) => unknown
}
