import { describe, expect, it } from 'vitest'
import { MADE_UP_ORBIT } from './madeUpManifests'
import { MADE_UP_PROBLEMS } from './madeUpProblems'
import type { Manifest, Problem } from './problem'
import { problemDataErrors, type ProblemFolder } from './problemDataErrors'
import { PROBLEM_FOLDERS } from './problemFolders'
import { PROBLEMS } from './problems'

// MADE UP FOR TESTS (madeUpManifests.ts), never real problems. These two break no rule, and each
// test below breaks one.
const CONTRACT = MADE_UP_ORBIT.contract

const MADE_UP_TS: ProblemFolder = {
  manifest: MADE_UP_ORBIT,
  starter: { 'solution.ts': `${CONTRACT} {}` },
  reference: { 'solution.ts': `${CONTRACT} { return }` },
  wrongSolutions: { throws: { 'solution.ts': `${CONTRACT} { throw 1 }` } },
  testedWrongSolutions: [{ 'solution.ts': `${CONTRACT} { throw 1 }` }],
  testNames: ['one', 'two'],
}

const MADE_UP_REACT: ProblemFolder = {
  manifest: {
    ...MADE_UP_ORBIT,
    stack: 'react-ts',
    files: ['App.tsx', 'App.css', 'main.tsx'],
    entryFile: 'main.tsx',
    tailwind: true,
    allowedImports: ['react', 'react-dom'],
  },
  starter: { 'App.css': '', 'App.tsx': `${CONTRACT} {}`, 'main.tsx': '' },
  reference: { 'App.css': '', 'App.tsx': `${CONTRACT} { return }`, 'main.tsx': '' },
  wrongSolutions: { throws: { 'App.tsx': `${CONTRACT} { throw 1 }` } },
  testedWrongSolutions: [{ 'App.tsx': `${CONTRACT} { throw 1 }` }],
  testNames: ['one'],
}

/** The same folder with some of its manifest changed. */
const withManifest = (folder: ProblemFolder, changes: Partial<Manifest>): ProblemFolder => ({
  ...folder,
  manifest: { ...folder.manifest, ...changes } as Manifest,
})

describe('problemDataErrors, on made-up problems', () => {
  it.each([
    ['ts', MADE_UP_TS],
    ['react-ts', MADE_UP_REACT],
  ])('finds nothing wrong with a %s problem that keeps every rule', (_, folder) => {
    expect(problemDataErrors(folder)).toEqual([])
  })

  it.each(['starter', 'reference'] as const)(
    'reports a listed file that the %s folder lacks',
    (kind) => {
      const files = { ...MADE_UP_REACT[kind] }
      delete files['main.tsx']

      expect(problemDataErrors({ ...MADE_UP_REACT, [kind]: files })).toEqual([
        `The ${kind} folder has no "main.tsx".`,
      ])
    },
  )

  it.each(['starter', 'reference'] as const)(
    'reports a file in the %s folder that is not listed',
    (kind) => {
      const files = { ...MADE_UP_REACT[kind], 'Card.tsx': '' }

      expect(problemDataErrors({ ...MADE_UP_REACT, [kind]: files })).toEqual([
        `The ${kind} folder has "Card.tsx", which is not on the files list.`,
      ])
    },
  )

  it("reports a wrong solution's file that is not listed", () => {
    const folder: ProblemFolder = {
      ...MADE_UP_REACT,
      wrongSolutions: { throws: { 'Card.tsx': '' } },
      testedWrongSolutions: [{ 'Card.tsx': '' }],
    }

    expect(problemDataErrors(folder)).toEqual([
      'The wrong solution "throws" has "Card.tsx", which is not on the files list.',
    ])
  })

  it("reports a wrong solution's file that is the same as the reference solution's", () => {
    const changed = { ...MADE_UP_REACT.wrongSolutions.throws, 'main.tsx': '' }
    const folder: ProblemFolder = {
      ...MADE_UP_REACT,
      wrongSolutions: { throws: changed },
      testedWrongSolutions: [changed],
    }

    expect(problemDataErrors(folder)).toEqual([
      'The wrong solution "throws" has "main.tsx", which is the same as the reference solution\'s.',
    ])
  })

  it.each([
    ['another file', { 'main.tsx': 'broken' }],
    ['the same file with another text', { 'App.tsx': 'broken' }],
  ])('reports a wrong solution that no test runs, when the tested one has %s', (_, tested) => {
    expect(problemDataErrors({ ...MADE_UP_REACT, testedWrongSolutions: [tested] })).toEqual([
      'The wrong solution "throws" is not listed in wrongSolutions/index.ts, so no test runs it.',
    ])
  })

  it('reports a files list with nothing on it', () => {
    const empty = withManifest(
      { ...MADE_UP_TS, starter: {}, reference: {}, wrongSolutions: {}, testedWrongSolutions: [] },
      { files: [] },
    )

    expect(problemDataErrors(empty)).toEqual(['The files list is empty.'])
  })

  it('reports a contract that the first starter file does not hold, though another does', () => {
    const files = ['main.tsx', 'App.tsx', 'App.css']

    expect(problemDataErrors(withManifest(MADE_UP_REACT, { files }))).toEqual([
      'The first starter file, "main.tsx", does not contain the contract.',
    ])
  })

  it('ignores whitespace when it looks for the contract', () => {
    const starter = { 'solution.ts': 'export function madeUp(\n):\n  void {\n}' }

    expect(problemDataErrors({ ...MADE_UP_TS, starter })).toEqual([])
  })

  it('reports an entry file that is not listed', () => {
    expect(problemDataErrors(withManifest(MADE_UP_REACT, { entryFile: 'index.tsx' }))).toEqual([
      'The entry file, "index.tsx", is not on the files list.',
    ])
  })

  it('reports a name that breaks the file rules', () => {
    const add = { 'app.ts': '' }
    const folder: ProblemFolder = {
      ...MADE_UP_REACT,
      starter: { ...MADE_UP_REACT.starter, ...add },
      reference: { ...MADE_UP_REACT.reference, ...add },
    }
    const files = [...MADE_UP_REACT.manifest.files, 'app.ts']

    expect(problemDataErrors(withManifest(folder, { files }))).toEqual([
      '"app.ts" clashes with "App.tsx": one import could mean either.',
    ])
  })

  it.each<[string, Partial<Manifest>, string]>([
    ['an entry file', { entryFile: 'solution.ts' }, 'This is a ts problem, but it has an entry file.'],
    ['Tailwind', { tailwind: true }, 'This is a ts problem, but Tailwind is on.'],
  ])('reports a ts problem with %s', (_, changes, error) => {
    expect(problemDataErrors(withManifest(MADE_UP_TS, changes))).toEqual([error])
  })

  // The spec's "Runtimes" and "Dependencies" name what the React runtime holds.
  it.each([
    'react',
    'react-dom',
    '@testing-library/react',
    '@testing-library/dom',
    '@testing-library/user-event',
  ])('reports a ts problem that allows %s', (name) => {
    const folder = withManifest(MADE_UP_TS, { allowedImports: ['left-pad', name] })

    expect(problemDataErrors(folder)).toEqual([
      `This is a ts problem, but it allows ${name}, which only the React runtime provides.`,
    ])
  })

  it('reports a react-ts problem that does not allow react', () => {
    const folder = withManifest(MADE_UP_REACT, { allowedImports: ['react-dom'] })

    expect(problemDataErrors(folder)).toEqual([
      'This is a react-ts problem, but it does not allow react.',
    ])
  })

  it('reports each name that two hidden tests share, once', () => {
    const testNames = ['one', 'two', 'one', 'three', 'one']

    expect(problemDataErrors({ ...MADE_UP_TS, testNames })).toEqual([
      'More than one hidden test is named "one".',
    ])
  })

  it('reports a problem with no hidden runtime test, though it has a hidden type test', () => {
    const folder = withManifest(MADE_UP_TS, { requires: ['typecheck'] })
    const hiddenTypeTestSource = "typeTest('one', () => {})"

    expect(problemDataErrors({ ...folder, testNames: [], hiddenTypeTestSource })).toEqual([
      'The problem has no hidden runtime test.',
    ])
  })

  it('reports a hidden type test on a problem that does not require typecheck', () => {
    const folder = { ...MADE_UP_TS, hiddenTypeTestSource: "typeTest('one', () => {})" }

    expect(problemDataErrors(folder)).toEqual([
      'The problem has a hidden type test, but it does not require typecheck.',
    ])
    expect(problemDataErrors(withManifest(folder, { requires: ['typecheck'] }))).toEqual([])
  })

  it('reports each name that two blocks of the hidden type test share, once', () => {
    const names = ['one', 'two', 'one', 'three', 'one']
    const folder = {
      ...withManifest(MADE_UP_TS, { requires: ['typecheck'] }),
      hiddenTypeTestSource: names.map((name) => `typeTest('${name}', () => {})`).join('\n'),
    }

    expect(problemDataErrors(folder)).toEqual(['More than one `typeTest` is named "one".'])
  })
})

describe('every problem, real and made-up', () => {
  // Without this, a folder could go unlisted, or a listed problem unchecked.
  it('is a folder on disk, named for its ID, and there are no others', () => {
    const ids = [...PROBLEMS, ...MADE_UP_PROBLEMS].map(({ manifest }) => manifest.id)

    expect(PROBLEM_FOLDERS.map(([name]) => name).toSorted()).toEqual(ids.toSorted())
  })

  it.each(PROBLEM_FOLDERS)('%s keeps every rule', (_, folder) => {
    expect(problemDataErrors(folder)).toEqual([])
  })

  it.each(PROBLEM_FOLDERS)('%s has a wrong solution and named hidden tests', (_, folder) => {
    expect(Object.keys(folder.wrongSolutions)).not.toEqual([])
    expect(folder.testNames).not.toEqual([])
  })
})

describe('the mark of a made-up problem', () => {
  const saysMadeUp = (text: string) => /^made-up\b/i.test(text)
  const isMarked = ({ manifest }: Problem) =>
    manifest.id.startsWith('MADE-UP-') && saysMadeUp(manifest.title)

  // The title is what the list and the pad show, so it is where a person sees the mark.
  it('is an ID that starts with MADE-UP- and a title that says so, on every one', () => {
    expect(MADE_UP_PROBLEMS).not.toEqual([])
    expect(MADE_UP_PROBLEMS.filter((problem) => !isMarked(problem))).toEqual([])
  })

  it('is on no real problem', () => {
    const marked = PROBLEMS.filter(
      ({ manifest }) => saysMadeUp(manifest.id) || saysMadeUp(manifest.title),
    )

    expect(marked).toEqual([])
  })
})
