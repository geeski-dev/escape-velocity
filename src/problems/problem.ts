/** What a problem is made of. Each one is a folder in this area (DECISIONS.md D2, D16). */
import type { Capability, FileTexts, RunProblem, Stack } from '../runner/runner'
import type { Codename } from './codenames'

/** The fields every manifest has, whichever pool it is in. */
interface ManifestFields {
  /** Stable: later features key what they save by it. */
  id: string
  title: string
  /**
   * The bank's type, kept for its filters. The type each block kind carries is
   * in the block-kind table, `docs/question-bank.md` §0.1.
   */
  type: 'practical' | 'api' | 'debugging'
  /**
   * The bank's finer grain, kept for its filters. The format each block kind
   * carries is in the block-kind table, `docs/question-bank.md` §0.1.
   */
  format: 'ui' | 'js' | 'dsa' | 'modeling' | 'dom' | 'extend' | 'tests' | 'backend' | 'perf'
  stack: Stack
  /** The names of the user's files, in tab order. The contract describes the first. */
  files: string[]
  /** The file the Preview renders, or `null` for none. Only a `react-ts` problem has one. */
  entryFile: string | null
  /** Whether Tailwind styles the problem. Only a `react-ts` problem's can be. */
  tailwind: boolean
  difficulty: 1 | 2 | 3 | 4 | 5
  /** Interview pace for an experienced candidate, in minutes. */
  target: number
  /** The Ascension countdown, in minutes. */
  window: number
  prompt: string
  /** The signature the hidden tests rely on. The starter's first file contains it, ignoring whitespace. */
  contract: string
  /** Shown under the contract. */
  contractNotes: string[]
  /** The requirements that each have a hidden test. */
  core: string[]
  requires: Capability[]
  /** The packages the user's code may import. */
  allowedImports: string[]
  /**
   * What kind of building block this is: one DSA pattern, one data-model shape
   * or one practical skill. It is the field the pools use. What each kind
   * carries is in the block-kind table, `docs/question-bank.md` §0.1.
   */
  blockKind: 'dsa' | 'data-model' | 'practical'
  /**
   * The families the problem belongs to, one or more. One family can appear in
   * both pools, as different problems.
   */
  families: string[]
  /** The bank's Shapes for the problem, such as `F7`. Empty if the bank gives it none (`—`). */
  shapes: string[]
  /** The fixed time slot the problem is cut to fit, in minutes. */
  timeBox: number
  /** The ID of the block this one starts by rebuilding, or `null` if it starts from scratch. */
  chainsFrom: string | null
  /** Prewritten hints, in the order they open. Never code. */
  hints: string[]
}

/** A problem written for Orbit. It has no codename. */
export interface OrbitManifest extends ManifestFields {
  /** Which pool the problem is written for. A problem belongs to one pool, never both. */
  pool: 'orbit'
  codename?: never
}

/** A problem written for Ascension. It carries a codename. */
export interface AscensionManifest extends ManifestFields {
  /** Which pool the problem is written for. A problem belongs to one pool, never both. */
  pool: 'ascension'
  /**
   * The next name on `CODENAMES` that no problem holds and that is not retired,
   * copied in when the problem is written. It says nothing about the problem.
   */
  codename: Codename
}

/**
 * A problem's typed data: everything the pad shows about it, its files, the
 * capabilities it requires, the imports it allows, and where it sits among other problems.
 *
 * `prompt`, `contractNotes` and `core` may hold `code` spans and `**bold**`.
 */
export type Manifest = OrbitManifest | AscensionManifest

/** Which mode a problem is written for. */
export type Pool = Manifest['pool']

export interface Problem {
  manifest: Manifest
  /** The files the problem opens with: name to text. Nothing lints or type-checks them. */
  starter: FileTexts
  /** Never shown in the pad. */
  hiddenTestSource: string
  /** Its hidden type test, if it has one. Never shown in the pad. */
  hiddenTypeTestSource?: string
}

/** Files read from one folder, keyed by name in place of path. */
export function filesByName(filesByPath: FileTexts): FileTexts {
  return Object.fromEntries(
    Object.entries(filesByPath).map(([path, text]) => [path.slice(path.lastIndexOf('/') + 1), text]),
  )
}

/** The part of a problem that a Run needs. */
export function toRunProblem({
  manifest,
  hiddenTestSource,
  hiddenTypeTestSource,
}: Problem): RunProblem {
  const { requires, allowedImports, stack } = manifest
  return { hiddenTestSource, hiddenTypeTestSource, requires, allowedImports, stack }
}
