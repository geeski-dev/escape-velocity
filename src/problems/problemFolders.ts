/**
 * Every problem's folder, read from disk, reference and wrong solutions included.
 * Only tests import this: the app must never hold a solution. `problemFolders.test.ts` fails if
 * any other file does.
 */
import type { FileTexts } from '../runner/runner'
import type { Manifest } from './problem'
import type { ProblemFolder } from './problemDataErrors'

const manifests = import.meta.glob<Manifest>('./*/manifest.ts', {
  import: 'manifest',
  eager: true,
})
const testNames = import.meta.glob<readonly string[]>('./*/testNames.ts', {
  import: 'TEST_NAMES',
  eager: true,
})
const hiddenTypeTests = import.meta.glob<string>('./*/hiddenTypeTest.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const wrongSolutionLists = import.meta.glob<readonly { changed: FileTexts }[]>(
  './*/wrongSolutions/index.ts',
  { import: 'wrongSolutions', eager: true },
)
// `**`, so that a file in a folder of its own is seen, and refused, not passed over.
const starters = import.meta.glob<string>('./*/starter/**', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const references = import.meta.glob<string>('./*/reference/**', {
  query: '?raw',
  import: 'default',
  eager: true,
})
const wrongSolutions = import.meta.glob<string>('./*/wrongSolutions/*/**', {
  query: '?raw',
  import: 'default',
  eager: true,
})

/** The files whose path starts with `folder`, keyed by the rest of their path. */
function filesIn(folder: string, filesByPath: FileTexts): FileTexts {
  return Object.fromEntries(
    Object.entries(filesByPath).flatMap(([path, text]) =>
      path.startsWith(folder) ? [[path.slice(folder.length), text]] : [],
    ),
  )
}

/** The files on disk in one problem's folder. */
export function readFiles(
  name: string,
): Pick<ProblemFolder, 'starter' | 'reference' | 'wrongSolutions'> {
  const wrong: Record<string, FileTexts> = {}
  for (const [path, text] of Object.entries(filesIn(`./${name}/wrongSolutions/`, wrongSolutions))) {
    const [solution, ...file] = path.split('/')
    wrong[solution] = { ...wrong[solution], [file.join('/')]: text }
  }
  return {
    starter: filesIn(`./${name}/starter/`, starters),
    reference: filesIn(`./${name}/reference/`, references),
    wrongSolutions: wrong,
  }
}

function readFolder(name: string): ProblemFolder {
  return {
    manifest: manifests[`./${name}/manifest.ts`],
    ...readFiles(name),
    testedWrongSolutions: (wrongSolutionLists[`./${name}/wrongSolutions/index.ts`] ?? []).map(
      ({ changed }) => changed,
    ),
    testNames: testNames[`./${name}/testNames.ts`] ?? [],
    hiddenTypeTestSource:
      hiddenTypeTests[`./${name}/hiddenTypeTest.ts`] ??
      hiddenTypeTests[`./${name}/hiddenTypeTest.tsx`],
  }
}

/** Each problem folder, with its name. A folder is a problem's if it has a manifest. */
export const PROBLEM_FOLDERS: [name: string, folder: ProblemFolder][] = Object.keys(manifests)
  .map((path) => path.split('/')[1])
  .map((name) => [name, readFolder(name)])
