import { afterEach, describe, expect, it } from 'vitest'
import { oneTestProblem } from './fixtures/oneTestProblem/problem'
import { createRunner, type CompileError, type RunProblem } from './runner'
import { NO_TESTS, pollRun, trackRuns } from './testHelpers'

const { start, discardRuns } = trackRuns(createRunner())

/**
 * Runs the user's code against a problem that must not compile. Returns the
 * compile errors, having checked that they are all the Run emitted and that no
 * sandbox was made.
 */
async function compileErrors(code: string, problem: RunProblem): Promise<CompileError[]> {
  const { events } = start(code, problem)
  await pollRun(() => events).not.toHaveLength(0)

  // A Run emits "compile error" in place of making a sandbox, so that event alone, with no
  // iframe on the page, means none was made.
  expect(events).toEqual([{ type: 'compile error', errors: expect.any(Array) }])
  expect(document.querySelectorAll('iframe')).toHaveLength(0)
  const [event] = events
  return event.type === 'compile error' ? event.errors : []
}

afterEach(discardRuns)

/** The missing-export rule's error: against the user's file, with no place in it. */
const missingExport = (text: string): CompileError => ({
  file: 'solution.ts',
  position: null,
  text,
  missingExport: true,
})

describe('an import of a package the problem does not allow', () => {
  it('gives a compile error that names the package, and no sandbox', async () => {
    // The import is used: esbuild drops a TypeScript import whose names are never read.
    const code = `import leftPad from 'left-pad'\nconsole.log(leftPad('1', 3))\n`
    const errors = await compileErrors(code, NO_TESTS)

    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line: 1, column: 21 },
        text: 'This problem does not provide the package left-pad.',
        missingExport: false,
      },
    ])
  })

  it.each([
    ['a path inside a package', 'left-pad/lib/index.js', 'left-pad'],
    ['a scoped package', '@acme/strings', '@acme/strings'],
    ['a path inside a scoped package', '@acme/strings/pad', '@acme/strings'],
  ])('names the package when the import is of %s', async (_, imported, named) => {
    const errors = await compileErrors(`import '${imported}'\n`, NO_TESTS)

    expect(errors).toEqual([
      expect.objectContaining({ text: `This problem does not provide the package ${named}.` }),
    ])
  })
})

describe('an import of a package the problem allows', () => {
  // No problem's package has anything behind it yet, so the build still fails, on esbuild's own
  // error. Its text is as esbuild-wasm 0.28.2 gives it.
  it.each([
    ['the package', 'left-pad'],
    ['a path inside the package', 'left-pad/lib/index.js'],
  ])('passes the import rule when it is of %s', async (_, imported) => {
    const allowsLeftPad: RunProblem = { ...NO_TESTS, allowedImports: ['left-pad'] }
    const errors = await compileErrors(`import '${imported}'\n`, allowsLeftPad)

    expect(errors).toEqual([
      expect.objectContaining({ file: 'solution.ts', text: `Could not resolve "${imported}"` }),
    ])
  })
})

describe('the test API', () => {
  it("cannot be imported by the user's file: it is the hidden test's alone", async () => {
    const code = `import { test } from 'pad:test'\ntest('one of my own', () => {})\n`
    const errors = await compileErrors(code, oneTestProblem)

    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line: 1, column: 22 },
        text: 'This problem does not provide the package pad:test.',
        missingExport: false,
      },
    ])
  })
})

describe('the hidden test', () => {
  it("cannot be imported by the user's file", async () => {
    const errors = await compileErrors(`import './hidden-test'\n`, oneTestProblem)

    // esbuild's own text, as esbuild-wasm 0.28.2 gives it for a file that isn't there.
    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line: 1, column: 8 },
        text: 'Could not resolve "./hidden-test"',
        missingExport: false,
      },
    ])
  })
})

describe("the user's file", () => {
  it('is reached by the hidden test as `./solution` alone: with its extension it is not found', async () => {
    const importsWithExtension: RunProblem = {
      ...NO_TESTS,
      hiddenTestSource: `import './solution.ts'`,
    }
    const errors = await compileErrors('', importsWithExtension)

    // esbuild's own text, as esbuild-wasm 0.28.2 gives it for a file that isn't there.
    expect(errors).toEqual([
      {
        file: 'hidden-test.ts',
        position: { line: 1, column: 8 },
        text: 'Could not resolve "./solution.ts"',
        missingExport: false,
      },
    ])
  })
})

describe("a user's file that lacks the export the hidden test imports", () => {
  // The one-test problem's hidden test imports `remind`.
  it.each([
    ['exports another name', `export function remindMe() {}\n`],
    ['exports nothing', `function remind() {}\nconsole.log('ready')\n`],
    ['is empty', ''],
  ])('gives a compile error that names the export, when it %s', async (_, code) => {
    const errors = await compileErrors(code, oneTestProblem)

    expect(errors).toEqual([
      missingExport('No export named remind.'),
    ])
  })

  // Ticket 17's known cases: each compiled, and failed at run time, before it.
  it.each([
    ['assigns to `module.exports`', `function remind() {}\nmodule.exports = { remind }\n`],
    ['assigns to `exports`', `function remind() {}\nexports.remind = remind\n`],
    ['only reads `typeof module`', `function remind() {}\nconsole.log(typeof module)\n`],
    ['has a top-level `this`', `function remind() {}\nconsole.log(this)\n`],
    ['calls `eval` directly', `function remind() {}\neval('1')\n`],
    ['ends in `export = remind`', `function remind() {}\nexport = remind\n`],
    ['ends in `export = { remind }`', `function remind() {}\nexport = { remind }\n`],
  ])('gives a compile error that names the export, when it %s', async (_, code) => {
    const errors = await compileErrors(code, oneTestProblem)

    expect(errors).toEqual([
      missingExport('No export named remind.'),
    ])
  })

  it('gives only its own compile error, and not the missing export, when it also fails to build', async () => {
    const errors = await compileErrors('const ok = 1\nconst broken = = 2\n', oneTestProblem)

    // The text is esbuild's own, as esbuild-wasm 0.28.2 gives it for this code.
    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line: 2, column: 16 },
        text: 'Unexpected "="',
        missingExport: false,
      },
    ])
  })

  it('names every export that is missing, whatever its name', async () => {
    const importsTwo: RunProblem = {
      ...NO_TESTS,
      hiddenTestSource: `
        import { first, second } from './solution'

        console.log(first, second)
      `,
    }
    const errors = await compileErrors('', importsTwo)

    expect(errors.map(({ text }) => text)).toEqual([
      'No export named first.',
      'No export named second.',
    ])
  })
})

describe('a hidden test that imports the default export', () => {
  const importsDefault: RunProblem = {
    ...NO_TESTS,
    hiddenTestSource: `
      import remind from './solution'

      remind()
    `,
  }

  it.each([
    ['is empty', ''],
    ['exports nothing', `function remind() {}\nconsole.log('ready')\n`],
    ['exports only other names', `export function remind() {}\n`],
  ])("gives a compile error when the user's file %s", async (_, code) => {
    const errors = await compileErrors(code, importsDefault)

    expect(errors).toEqual([missingExport('No default export.')])
  })
})

describe('a hidden test that reads an export from a namespace import', () => {
  it("gives a compile error that names the export, when the user's file lacks it", async () => {
    const readsFromNamespace: RunProblem = {
      ...NO_TESTS,
      hiddenTestSource: `
        import * as solution from './solution'

        solution.remind()
      `,
    }
    const errors = await compileErrors(`export function remindMe() {}\n`, readsFromNamespace)

    expect(errors).toEqual([
      missingExport('No export named remind.'),
    ])
  })
})

describe('a hidden test that uses a decorator', () => {
  // acorn can't read a decorator, so the compiler lowers the hidden test before acorn reads it.
  const usesDecorator: RunProblem = {
    ...NO_TESTS,
    hiddenTestSource: `
      import { remind } from './solution'

      const unchanged = (value: unknown) => value

      @unchanged
      class Reminder {
        go() {
          remind()
        }
      }

      new Reminder().go()
    `,
  }

  it("gives a compile error that names the export, when the user's file lacks it", async () => {
    const errors = await compileErrors('', usesDecorator)

    expect(errors).toEqual([missingExport('No export named remind.')])
  })

  // Only the compiler's part is checked. The bundle is not lowered, and Chromium can't read a
  // decorator, so the sandbox then fails to load the script.
  it("compiles and makes a sandbox, when the user's file has the export", async () => {
    const { events } = start(`export function remind() {}\n`, usesDecorator)

    await pollRun(() => events).not.toHaveLength(0)

    expect(events[0]).toEqual({ type: 'started' })
  })
})

describe('an import of a URL', () => {
  it.each([
    ['with no scheme', '//esm.sh/left-pad'],
    ['with https:', 'https://esm.sh/left-pad'],
    ['with a scheme and no slashes', 'https:esm.sh/left-pad'],
    ['that is a data: URL', 'data:text/javascript,export default 1'],
  ])('gives a compile error at the import, and no sandbox, %s', async (_, url) => {
    const code = `import leftPad from '${url}'\nconsole.log(leftPad('1', 3))\n`
    const errors = await compileErrors(code, NO_TESTS)

    expect(errors).toEqual([
      {
        file: 'solution.ts',
        position: { line: 1, column: 21 },
        text: `Imports from a URL are not allowed: ${url}`,
        missingExport: false,
      },
    ])
  })
})
