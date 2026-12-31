import { TYPE_CHECK_OPTIONS } from '../runner/typeCheck/typeCheckOptions'

/**
 * The type check options as Monaco takes them. It wants TypeScript's own values where a
 * `tsconfig.json` has names, and its typings leave most of those out. `monacoTypeOptions.test.ts`
 * holds each to what TypeScript makes of the name.
 */
export const MONACO_TYPE_OPTIONS = {
  ...TYPE_CHECK_OPTIONS,
  target: 10, // ES2023
  lib: TYPE_CHECK_OPTIONS.lib.map((name) => `lib.${name.toLowerCase()}.d.ts`),
  module: 99, // ESNext
  moduleResolution: 100, // bundler
  moduleDetection: 3, // force
  jsx: 4, // react-jsx
}
