import type { Manifest } from '../problem'

/** MADE UP: not a practice problem. It is only on the dev-only made-up route. */
export const manifest: Manifest = {
  id: 'MADE-UP-TYPES-1',
  title: 'Made-up: say it loudly',
  type: 'practical',
  format: 'js',
  stack: 'ts',
  files: ['solution.ts', 'words.ts'],
  entryFile: null,
  tailwind: false,
  difficulty: 1,
  target: 5,
  window: 10,
  prompt:
    'Made up, to try the pad with two files. Implement `loud(word)` in `words.ts`, and use it in `solution.ts` to implement `cheer(word)`.',
  contract:
    'export function cheer<Word extends string>(word: Word): `${Loud<Word>} ${Loud<Word>}`',
  contractNotes: ['`words.ts` exports `loud(word)` and the type of what it returns, `Loud<Word>`.'],
  core: [
    "`loud('go')` puts the word in capitals.",
    "`loud('go')` ends the word with one exclamation mark.",
    "`cheer('go')` says the loud word twice, with a space between.",
    "The type of `cheer('go')` is `'GO! GO!'`, not `string`.",
  ],
  requires: ['typecheck'],
  allowedImports: [],
  pool: 'orbit',
  blockKind: 'practical',
  families: ['Made up'],
  shapes: [],
  timeBox: 5,
  chainsFrom: null,
  hints: [],
}
