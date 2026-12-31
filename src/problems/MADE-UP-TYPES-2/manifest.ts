import type { Manifest } from '../problem'

/** MADE UP: not a practice problem. It is only on the dev-only made-up route. */
export const manifest: Manifest = {
  id: 'MADE-UP-TYPES-2',
  title: 'Made-up: describe a kettle',
  type: 'practical',
  format: 'modeling',
  stack: 'ts',
  files: ['solution.ts'],
  entryFile: null,
  tailwind: false,
  difficulty: 1,
  target: 5,
  window: 10,
  prompt:
    'Made up, to try the pad with a problem that is all types. Fill in `Kettle` in `solution.ts`: its `colour`, how many `litres` it holds, and its `name`.',
  contract: 'export interface Kettle',
  contractNotes: ['There is no code to write. The type rows in Test output say what is left.'],
  core: [
    'A kettle is red or blue.',
    'A kettle holds a number of litres.',
    'A kettle can have a name, or none.',
  ],
  requires: ['typecheck'],
  allowedImports: [],
  pool: 'orbit',
  blockKind: 'data-model',
  families: ['Made up'],
  shapes: [],
  timeBox: 5,
  chainsFrom: null,
  hints: [],
}
