/**
 * The type check options: the one list of compiler options that the user's code is held to, written
 * as in a `tsconfig.json` (`.scratch/pad-react-preview/spec.md`, "Type checker"). The type checker
 * uses all of it, and `src/pad/monacoTypeOptions.ts` gives it to the editor. The two can still differ
 * on a rare case, because the editor's TypeScript is older (DECISIONS.md D18). Every other option
 * keeps TypeScript's default.
 */
export const TYPE_CHECK_OPTIONS = {
  // Set outright: it is TypeScript 6's default, but not that of Monaco's 5.9.3.
  strict: true,
  // Unused code is not a type error.
  noUnusedLocals: false,
  noUnusedParameters: false,
  target: 'ES2023',
  // Monaco's 5.9.3 still keeps DOM.Iterable apart from DOM.
  lib: ['ES2023', 'DOM', 'DOM.Iterable'],
  module: 'ESNext',
  // `./Name`, with no extension.
  moduleResolution: 'bundler',
  // Every file is a module, an empty one too. Else files with no import or export share one scope,
  // and a name in two of them clashes.
  moduleDetection: 'force',
  // `./Name.tsx`.
  allowImportingTsExtensions: true,
  // The automatic runtime, as the compiler has it.
  jsx: 'react-jsx',
  // No type package is picked up unless the checker is given it.
  types: [],
  // Only the user's files and the hidden type test are checked.
  skipLibCheck: true,
  noEmit: true,
}
