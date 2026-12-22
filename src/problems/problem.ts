/** What a problem is made of. Each one is a folder in this area (DECISIONS.md D2). */
import type { Capability, RunProblem } from '../runner/runner'

/**
 * A problem's typed data: everything the pad shows about it, the capabilities
 * it requires and the imports it allows.
 *
 * `prompt`, `contractNotes` and `core` may hold `code` spans and `**bold**`.
 */
export interface Manifest {
  /** Stable: later features key what they save by it. */
  id: string
  title: string
  type: 'practical' | 'api' | 'debugging'
  format: 'ui' | 'js' | 'modeling' | 'dom' | 'extend' | 'tests' | 'backend' | 'perf'
  stack: 'react-ts' | 'ts' | 'vanilla'
  difficulty: 1 | 2 | 3 | 4 | 5
  /** Interview pace for an experienced candidate, in minutes. */
  target: number
  /** The Ascension countdown, in minutes. */
  window: number
  prompt: string
  /** The signature the hidden tests rely on. The starter contains it word for word. */
  contract: string
  /** Shown under the contract. */
  contractNotes: string[]
  /** The requirements that each have a hidden test. */
  core: string[]
  requires: Capability[]
  /** The packages the user's code may import. */
  allowedImports: string[]
}

export interface Problem {
  manifest: Manifest
  /** The code the problem opens with. Text: nothing lints or type-checks it. */
  starter: string
  /** Never shown in the pad. */
  hiddenTestSource: string
}

/** The part of a problem that a Run needs. */
export function toRunProblem({ manifest, hiddenTestSource }: Problem): RunProblem {
  const { requires, allowedImports } = manifest
  return { hiddenTestSource, requires, allowedImports }
}
