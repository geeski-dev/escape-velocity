/**
 * MADE UP FOR TESTS. These are not practice problems: what is made up appears only on the
 * dev-only made-up route (`madeUpProblems.ts`), never in a pool's list. These exist so tests can
 * check the rules for Ascension problems while the Ascension pool is empty. Never copy a real
 * problem into this file.
 */
import type { Codename } from './codenames'
import type { AscensionManifest, OrbitManifest } from './problem'

export const MADE_UP_ORBIT: OrbitManifest = {
  id: 'MADE-UP-ORBIT',
  title: 'Made-up Orbit problem',
  type: 'practical',
  format: 'dsa',
  stack: 'ts',
  files: ['solution.ts'],
  entryFile: null,
  tailwind: false,
  difficulty: 1,
  target: 5,
  window: 10,
  prompt: 'Made up for tests.',
  contract: 'export function madeUp(): void',
  contractNotes: [],
  core: ['Made up for tests.'],
  requires: [],
  allowedImports: [],
  pool: 'orbit',
  blockKind: 'dsa',
  families: ['Made up'],
  shapes: ['F0'],
  timeBox: 5,
  chainsFrom: null,
  hints: [],
}

/** A made-up Ascension problem holding `codename`, with an ID of its own. */
export function madeUpAscension(id: string, codename: Codename): AscensionManifest {
  return { ...MADE_UP_ORBIT, id, title: 'Made-up Ascension problem', pool: 'ascension', codename }
}
