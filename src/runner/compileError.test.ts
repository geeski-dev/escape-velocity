import { describe, expect, it } from 'vitest'
import { compileError } from './compileError'

const FILES = ['solution.ts', 'helpers.ts']

describe("a compile error made from one of esbuild's messages", () => {
  it('names the file and the place, with the build\'s own prefix taken off the file', () => {
    // esbuild-wasm 0.28.2's message for `const ok = 1\nconst broken = = 2\n`, which the runner's
    // tests pin for `solution.ts`. Here the file is `helpers.ts`.
    const message = {
      text: 'Unexpected "="',
      location: { file: 'pad:helpers.ts', line: 2, column: 15, lineText: 'const broken = = 2' },
    }

    expect(compileError(message, FILES)).toEqual({
      file: 'helpers.ts',
      position: { line: 2, column: 16 },
      text: 'Unexpected "="',
      missingExport: false,
    })
  })

  it('counts the column in characters, as an editor does, not in bytes', () => {
    // esbuild counts a column in UTF-8 bytes from 0: `é` is two, `→` three and `😀` four.
    const lineText = `const s = 'é→😀'; const broken = = 2`
    const column = new TextEncoder().encode(`const s = 'é→😀'; const broken = `).length
    const message = { text: 'Unexpected "="', location: { file: 'pad:solution.ts', line: 1, column, lineText } }

    // The emoji counts as two characters, so the second `=` is the 34th.
    expect(compileError(message, FILES).position).toEqual({ line: 1, column: 34 })
  })

  it("names a file in its text as the user knows it, without the build's prefix", () => {
    // The text is esbuild-wasm 0.28.2's, for `solution.ts` reading a name `helpers.ts` lacks. The
    // runner's tests pin it with its real place; this place is made up.
    const message = {
      text: 'No matching export in "pad:helpers.ts" for import "double"',
      location: {
        file: 'pad:solution.ts',
        line: 1,
        column: 9,
        lineText: `import { double } from './helpers'`,
      },
    }

    expect(compileError(message, FILES)).toMatchObject({
      file: 'solution.ts',
      text: 'No matching export in "helpers.ts" for import "double"',
    })
  })

  it('leaves alone a text that only looks like it names a file of the build', () => {
    const message = { text: 'Could not resolve "pad:other.ts"', location: null }

    expect(compileError(message, FILES).text).toBe('Could not resolve "pad:other.ts"')
  })

  it('names no file when the message has no place', () => {
    const message = { text: 'The build was stopped', location: null }

    expect(compileError(message, FILES)).toEqual({
      file: null,
      position: null,
      text: 'The build was stopped',
      missingExport: false,
    })
  })
})
