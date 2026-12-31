/** What a wrong solution is, and what it is as a whole set of files. Only tests import this. */
import type { FileTexts } from '../runner/runner'

export interface WrongSolution<TestName extends string, TypeRowName extends string = never> {
  name: string
  /** Only the files it changes. The others are the reference solution's. */
  changed: FileTexts
  /** The names of the hidden tests it fails, in order. It passes all the others. */
  fails: TestName[]
  /** The names of the type rows it fails, in order, on a problem that checks types. The same goes. */
  failsTypeRows?: TypeRowName[]
}

/**
 * The files a wrong solution runs as: the ones it changes, laid over the reference solution's.
 * Every test that runs a wrong solution goes through this.
 */
export function wrongSolutionFiles(reference: FileTexts, changed: FileTexts): FileTexts {
  return { ...reference, ...changed }
}
