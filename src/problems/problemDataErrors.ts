import { fileNameError } from '../runner/fileRules'
import type { FileTexts } from '../runner/runner'
import { typeTestNames } from '../runner/typeCheck/typeChecker'
import type { Manifest } from './problem'

/** The packages that only the React runtime provides, so only a `react-ts` problem may allow them. */
const REACT_RUNTIME_PACKAGES = [
  'react',
  'react-dom',
  '@testing-library/react',
  '@testing-library/dom',
  '@testing-library/user-event',
]

/** Everything in a problem's folder that the rules read. */
export interface ProblemFolder {
  manifest: Manifest
  starter: FileTexts
  reference: FileTexts
  /** Each wrong solution's own files, by the name of its folder. */
  wrongSolutions: Record<string, FileTexts>
  /** The files of each wrong solution the tests run, from `wrongSolutions/index.ts`. */
  testedWrongSolutions: readonly FileTexts[]
  /** The names of its hidden tests, in order. */
  testNames: readonly string[]
  /** The source of its hidden type test, if it has one. */
  hiddenTypeTestSource?: string
}

/**
 * The rules every problem keeps (`.scratch/pad-react-preview/spec.md`, "Problem data"). Returns one
 * line for each way this one breaks them.
 */
export function problemDataErrors(folder: ProblemFolder): string[] {
  const { files, contract, entryFile, tailwind, stack, allowedImports, requires } = folder.manifest
  const found: string[] = []

  if (files.length === 0) found.push('The files list is empty.')
  // Each name is held against those before it, so a clash is reported once.
  files.forEach((name, index) => {
    const error = fileNameError(name, files.slice(0, index))
    if (error !== null) found.push(error)
  })
  for (const kind of ['starter', 'reference'] as const) {
    for (const name of files) {
      if (!(name in folder[kind])) found.push(`The ${kind} folder has no "${name}".`)
    }
    found.push(...unlisted(`The ${kind} folder`, folder[kind], files))
  }
  for (const [name, changed] of Object.entries(folder.wrongSolutions)) {
    found.push(...unlisted(`The wrong solution "${name}"`, changed, files))
    // It holds only the files it changes: every other file comes from the reference solution.
    for (const [file, text] of Object.entries(changed)) {
      if (folder.reference[file] === text) {
        found.push(
          `The wrong solution "${name}" has "${file}", which is the same as the reference solution's.`,
        )
      }
    }
    if (!folder.testedWrongSolutions.some((tested) => sameFiles(tested, changed))) {
      found.push(
        `The wrong solution "${name}" is not listed in wrongSolutions/index.ts, so no test runs it.`,
      )
    }
  }

  // Nothing type-checks the starter, so this is what keeps the two from drifting apart. A first
  // file the folder lacks is reported above.
  const first = folder.starter[files[0]]
  if (first !== undefined && !withoutWhitespace(first).includes(withoutWhitespace(contract))) {
    found.push(`The first starter file, "${files[0]}", does not contain the contract.`)
  }
  if (entryFile !== null && !files.includes(entryFile)) {
    found.push(`The entry file, "${entryFile}", is not on the files list.`)
  }

  if (stack === 'react-ts') {
    // So that its entry file can use StrictMode.
    if (!allowedImports.includes('react')) {
      found.push('This is a react-ts problem, but it does not allow react.')
    }
  } else {
    if (entryFile !== null) found.push(`This is a ${stack} problem, but it has an entry file.`)
    if (tailwind) found.push(`This is a ${stack} problem, but Tailwind is on.`)
    for (const name of allowedImports.filter((name) => REACT_RUNTIME_PACKAGES.includes(name))) {
      found.push(
        `This is a ${stack} problem, but it allows ${name}, which only the React runtime provides.`,
      )
    }
  }

  const { testNames, hiddenTypeTestSource } = folder
  if (testNames.length === 0) found.push('The problem has no hidden runtime test.')
  for (const name of repeated(testNames)) found.push(`More than one hidden test is named "${name}".`)
  if (hiddenTypeTestSource !== undefined) {
    if (!requires.includes('typecheck')) {
      found.push('The problem has a hidden type test, but it does not require typecheck.')
    }
    for (const name of repeated(typeTestNames(hiddenTypeTestSource, stack))) {
      found.push(`More than one \`typeTest\` is named "${name}".`)
    }
  }
  return found
}

/** The names that appear more than once, each of them once. */
const repeated = (names: readonly string[]) =>
  new Set(names.filter((name, index) => names.indexOf(name) !== index))

const withoutWhitespace = (text: string) => text.replace(/\s/g, '')

function sameFiles(a: FileTexts, b: FileTexts): boolean {
  const names = Object.keys(a)
  return names.length === Object.keys(b).length && names.every((name) => a[name] === b[name])
}

function unlisted(where: string, held: FileTexts, listed: string[]): string[] {
  return Object.keys(held)
    .filter((name) => !listed.includes(name))
    .map((name) => `${where} has "${name}", which is not on the files list.`)
}
