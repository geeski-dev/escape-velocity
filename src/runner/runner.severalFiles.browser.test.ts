import { afterEach, describe, expect, it } from 'vitest'
import { createRunner, type CompileError, type FileTexts, type RunProblem } from './runner'
import { frameAt, trackRuns } from './testHelpers'

const { runToTestsDone, compileErrors, discardRuns } = trackRuns(createRunner())

afterEach(discardRuns)

/**
 * MADE UP FOR TESTS. Not a problem: three files that import each other, with and without
 * the extension, and re-export each other's names.
 */
const FILES: FileTexts = {
  'solution.ts': `
    import { double } from './helpers'
    import { UNIT } from './units.ts'

    export { triple } from './helpers.ts'
    export * from './units'

    export function measure(length: number) {
      return double(length) + ' ' + UNIT
    }
  `,
  'helpers.ts': `
    export function double(n: number) {
      return n * 2
    }

    export function triple(n: number) {
      return n * 3
    }

    export function halve(n: number) {
      return n / 2
    }
  `,
  'units.ts': `export const UNIT = 'made-up units'\n`,
}

const TEST_NAMES = ['measures', 're-exports', 'halves']

/** MADE UP FOR TESTS. Its hidden test imports two of the files, one with its extension. */
const madeUpProblem: RunProblem = {
  hiddenTestSource: `
    import { expect, test } from 'pad:test'
    import { measure, triple, UNIT } from './solution'
    import { halve } from './helpers.ts'

    test('measures', () => {
      expect(measure(2)).to.equal('4 made-up units')
    })

    test('re-exports', () => {
      expect([triple(2), UNIT]).to.deep.equal([6, 'made-up units'])
    })

    test('halves', () => {
      expect(halve(4)).to.equal(2)
    })
  `,
  requires: [],
  allowedImports: [],
  stack: 'ts',
}

describe('a Run of several files', () => {
  it('passes when the files and the hidden test import them by `./Name` and by `./Name.ext`', async () => {
    const events = await runToTestsDone(FILES, madeUpProblem)

    expect(events).toEqual([
      { type: 'started' },
      { type: 'loaded' },
      { type: 'plan', tests: TEST_NAMES },
      ...TEST_NAMES.map((name) => ({ type: 'test', name, result: 'passed' })),
      { type: 'tests done' },
    ])
  })
})

describe('a file that lacks an export the hidden test imports from it', () => {
  const missingExport = (file: string, text: string): CompileError => ({
    file,
    position: null,
    text,
    missingExport: true,
  })
  const without = (file: string, line: string): FileTexts => {
    expect(FILES[file]).toContain(line)
    return { ...FILES, [file]: FILES[file].replace(line, '') }
  }

  /** The second file without `halve`, which only the hidden test imports. */
  const helpersWithoutHalve = FILES['helpers.ts'].replace('halve', 'half')

  it('gives a compile error against that file, when it is the second file', async () => {
    const files = { ...FILES, 'helpers.ts': helpersWithoutHalve }
    const errors = await compileErrors(files, madeUpProblem)

    expect(errors).toEqual([missingExport('helpers.ts', 'No export named halve.')])
  })

  it.each([
    ['one name', `export { triple } from './helpers.ts'`, 'No export named triple.'],
    ['every name', `export * from './units'`, 'No export named UNIT.'],
  ])('gives a compile error when the missing export is a re-export of %s', async (_, line, text) => {
    const errors = await compileErrors(without('solution.ts', line), madeUpProblem)

    expect(errors).toEqual([missingExport('solution.ts', text)])
  })

  // esbuild lists such a name among the file's exports, and builds a script that fails when it runs.
  it.each([
    ['in one line', FILES['solution.ts']],
    [
      'by an import and an export',
      FILES['solution.ts'].replace(
        `export { triple } from './helpers.ts'`,
        `import { triple } from './helpers'\n    export { triple }`,
      ),
    ],
  ])(
    'gives a compile error when the file re-exports a name the other file lacks, %s',
    async (_, solution) => {
      const helpers = FILES['helpers.ts'].replace('triple', 'treble')
      const files = { ...FILES, 'solution.ts': solution, 'helpers.ts': helpers }
      const errors = await compileErrors(files, madeUpProblem)

      expect(errors).toEqual([
        missingExport(
          'solution.ts',
          'No export named triple: it is re-exported from a file that does not export it.',
        ),
      ])
    },
  )

  it('gives a compile error against each file that lacks one', async () => {
    const files = {
      ...without('solution.ts', `export * from './units'`),
      'helpers.ts': helpersWithoutHalve,
    }
    const errors = await compileErrors(files, madeUpProblem)

    expect(errors).toEqual([
      missingExport('solution.ts', 'No export named UNIT.'),
      missingExport('helpers.ts', 'No export named halve.'),
    ])
  })
})

describe('a file that reads a name another file lacks', () => {
  it("gives esbuild's compile error at the import, naming the other file as the user knows it", async () => {
    const files = { ...FILES, 'helpers.ts': FILES['helpers.ts'].replace('double', 'twice') }
    const errors = await compileErrors(files, madeUpProblem)

    const { line, column } = frameAt(FILES['solution.ts'], 'double }')
    // The text is esbuild's own, as esbuild-wasm 0.28.2 gives it, less its `pad:` before the file.
    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line, column },
        text: 'No matching export in "helpers.ts" for import "double"',
        missingExport: false,
      },
    ])
  })
})

describe('an error thrown in the second file', () => {
  it('has a frame for each line of the user\'s files, each naming its file, and none in the hidden test', async () => {
    const helpers = `
      export function double(n: number): number {
        throw new RangeError('cannot double ' + n)
      }

      export function triple() {}
      export function halve() {}
    `
    const events = await runToTestsDone({ ...FILES, 'helpers.ts': helpers }, madeUpProblem)

    expect(events).toContainEqual({
      type: 'test',
      name: 'measures',
      result: 'failed',
      message: 'RangeError: cannot double 2',
      detail: null,
      error: {
        name: 'RangeError',
        message: 'cannot double 2',
        frames: [
          frameAt(helpers, 'new RangeError', 'helpers.ts'),
          frameAt(FILES['solution.ts'], 'double(length)', 'solution.ts'),
        ],
      },
    })
  })
})

describe("an import that names none of the user's files", () => {
  /** The second file with one more line, an import, at its top. */
  const helpersImporting = (importPath: string): FileTexts => ({
    ...FILES,
    'helpers.ts': `import '${importPath}'\n${FILES['helpers.ts']}`,
  })

  it.each([
    ['a file that is not there', './helper', 'There is no file named helper.'],
    ['a file under another extension', './units.tsx', 'There is no file named units.tsx.'],
    ['a file in another case', './Units', 'There is no file named Units. Did you mean units.ts?'],
    ['a folder', './lib/units', 'Imports from a folder are not allowed: ./lib/units'],
    ['a file up a folder', '../units', "Imports from outside the problem's files are not allowed: ../units"],
  ])('is a compile error in the file that holds it: %s', async (_, importPath, text) => {
    const errors = await compileErrors(helpersImporting(importPath), madeUpProblem)

    expect(errors).toEqual([
      { file: 'helpers.ts', position: { line: 1, column: 8 }, text, missingExport: false },
    ])
  })

  it.each([
    ['a file that is not there', './helper', 'There is no file named helper.'],
    ['a folder', './lib/units', 'Imports from a folder are not allowed: ./lib/units'],
    ['a file up a folder', '../units', "Imports from outside the problem's files are not allowed: ../units"],
  ])('is a compile error in the hidden test, when it holds it: %s', async (_, importPath, text) => {
    const problem = { ...madeUpProblem, hiddenTestSource: `import '${importPath}'\n` }
    const errors = await compileErrors(FILES, problem)

    expect(errors).toEqual([
      { file: 'hidden-test.ts', position: { line: 1, column: 8 }, text, missingExport: false },
    ])
  })
})
