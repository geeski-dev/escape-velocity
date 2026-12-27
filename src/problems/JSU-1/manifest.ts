import type { Manifest } from '../problem'

export const manifest: Manifest = {
  id: 'JSU-1',
  title: 'Debounce with cancel and flush',
  type: 'practical',
  format: 'js',
  stack: 'ts',
  files: ['solution.ts'],
  entryFile: null,
  tailwind: false,
  difficulty: 2,
  target: 20,
  window: 30,
  prompt:
    'Implement `debounce(fn, wait, options)` returning a function with `.cancel()` and `.flush()`.',
  contract:
    'export function debounce<F extends (...args: any[]) => any>(fn: F, wait: number, options?: { leading?: boolean; trailing?: boolean })',
  contractNotes: ['Defaults: `leading: false`, `trailing: true`.'],
  core: [
    'The trailing call fires `wait` ms after the **last** call, with the latest args and `this`.',
    '`leading: true` fires on the first call of a burst, with its own args and `this`; with both edges on, a single call fires once.',
    '`cancel()` drops the pending call; `flush()` runs it immediately, and does nothing if nothing is pending.',
  ],
  requires: ['clock'],
  allowedImports: [],
  pool: 'orbit',
  blockKind: 'practical',
  families: ['JS utility'],
  shapes: ['F7'],
  timeBox: 20,
  chainsFrom: null,
  hints: [],
}
