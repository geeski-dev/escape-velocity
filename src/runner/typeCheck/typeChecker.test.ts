import reactTypes from 'virtual:react-types'
import libraries from 'virtual:type-libraries'
import { describe, expect, it } from 'vitest'
import type { FileTexts } from '../runner'
import { createTypeChecker, typeTestNames, type TypeCheckInput } from './typeChecker'

// The checker's core on the repo's own TypeScript. MADE UP FOR TESTS: every file here.
const checkTypes = createTypeChecker({ ...libraries, ...reactTypes })

const check = (files: FileTexts, hiddenTypeTestSource?: string) =>
  checkTypes({ files, stack: 'ts', hiddenTypeTestSource })

const PASSED = { name: 'Types check', passed: true, messages: [] }

describe('"Types check"', () => {
  it('passes, as the one row, when the files have no type error and there is no hidden type test', () => {
    const files = {
      'solution.ts': `import { half } from './words'\nexport const a: number = half(2)`,
      'words.ts': `export const half = (whole: number) => whole / 2`,
    }

    expect(check(files)).toEqual([PASSED])
  })

  it('fails with each error in the files: its file, its place counted from 1, and its text', () => {
    const files = {
      'solution.ts': `export const a: number = 'one'\n\n  export const b: string = 2`,
      'words.ts': `export const c: boolean = 3`,
    }

    expect(check(files)).toEqual([
      {
        name: 'Types check',
        passed: false,
        messages: [
          {
            file: 'solution.ts',
            position: { line: 1, column: 14 },
            text: "Type 'string' is not assignable to type 'number'.",
          },
          {
            file: 'solution.ts',
            position: { line: 3, column: 16 },
            text: "Type 'number' is not assignable to type 'string'.",
          },
          {
            file: 'words.ts',
            position: { line: 1, column: 14 },
            text: "Type 'number' is not assignable to type 'boolean'.",
          },
        ],
      },
    ])
  })

  it.each([
    ['an unused variable', `const spare = 1\nexport {}`],
    ['an unused parameter', `export function f(spare: number) {}`],
    ['an empty file', ``],
    ['what ES2023 and the DOM have', `export const a = [1].toSorted(), b = [...document.querySelectorAll('p')]`],
    ['an import that gives the extension', `import { word } from './words.ts'\nexport const a: string = word`],
  ])('passes with %s', (_, code) => {
    expect(check({ 'solution.ts': code, 'words.ts': `export const word = 'go'` })).toEqual([PASSED])
  })

  it.each([
    ['an implicit any', `export function f(x) { return x }`, /implicitly has an 'any' type/],
    ['a possible null', `document.querySelector('p').remove()`, /possibly 'null'/],
    ['a file that is not there', `import type { A } from './nothing'\nexport type B = A`, /'\.\/nothing'/],
    ["a name of Node's", `export const a = process.argv`, /'process'/],
  ])('fails with %s', (_, code, text) => {
    expect(check({ 'solution.ts': code })).toEqual([
      {
        name: 'Types check',
        passed: false,
        messages: [expect.objectContaining({ file: 'solution.ts', text: expect.stringMatching(text) })],
      },
    ])
  })
})

describe('a hidden type test', () => {
  const FILES = { 'solution.ts': `export interface Lamp { colour: 'red' | 'blue'; lit: boolean }` }

  const block = (name: string, body: string, hint?: string) =>
    `typeTest('${name}', () => {\n${body}\n}${hint === undefined ? '' : `, '${hint}'`})\n`
  const IMPORT = `import type { Lamp } from './solution'\n`
  const PASSING = block('takes a lamp', `const lamp: Lamp = { colour: 'red', lit: true }`)

  it('gives a row for each block, in order, after "Types check"', () => {
    const hidden =
      IMPORT +
      PASSING +
      block('refuses green', `const lamp: Lamp = { colour: 'green', lit: true }`)

    expect(check(FILES, hidden)).toEqual([
      PASSED,
      { name: 'takes a lamp', passed: true, messages: [] },
      { name: 'refuses green', passed: false, messages: [] },
    ])
  })

  it('passes a block whose `@ts-expect-error` line has an error under it, and fails one whose has none', () => {
    const expecting = (colour: string) =>
      `// @ts-expect-error: not a colour\nconst lamp: Lamp = { colour: '${colour}', lit: true }`
    const hidden = IMPORT + block('green', expecting('green')) + block('red', expecting('red'))

    expect(check(FILES, hidden)).toEqual([
      PASSED,
      { name: 'green', passed: true, messages: [] },
      { name: 'red', passed: false, messages: [] },
    ])
  })

  it("shows a failed block's hint, and a passed one's not", () => {
    const hidden =
      IMPORT +
      block('takes a lamp', `const lamp: Lamp = { colour: 'red', lit: true }`, 'Unseen.') +
      block('is dim', `const lamp: Lamp = { colour: 'red' }`, 'Not every lamp is lit.')

    expect(check(FILES, hidden)).toEqual([
      PASSED,
      { name: 'takes a lamp', passed: true, messages: [] },
      {
        name: 'is dim',
        passed: false,
        messages: [{ file: null, position: null, text: 'Not every lamp is lit.' }],
      },
    ])
  })

  // TypeScript's own text repeats the hidden file's names and values.
  it('gives nothing away: no name or value of a failed block is in any row', () => {
    const hidden =
      IMPORT +
      block('has a property', `const lamp: Lamp = { colour: 'red', lit: true, wattage: 60 }`) +
      block('has a colour', `const lamp: Lamp = { colour: 'chartreuse', lit: true }`, 'Look again.')

    const rows = check(FILES, hidden)

    expect(rows.map(({ passed }) => passed)).toEqual([true, false, false])
    expect(JSON.stringify(rows)).not.toMatch(/wattage|chartreuse|assignable|hidden/)
  })

  it("does not blame the user's files for its own errors, nor pass a block for theirs", () => {
    const files = { 'solution.ts': `${FILES['solution.ts']}\nexport const a: number = 'one'` }

    expect(check(files, IMPORT + PASSING).map(({ passed }) => passed)).toEqual([false, true])
  })

  // Until ticket 31 names what is missing. A block would otherwise pass on a type that isn't there.
  it('fails every block when there is an error outside them, such as a type the file lacks', () => {
    const files = { 'solution.ts': `export interface Lantern { lit: boolean }` }

    expect(check(files, IMPORT + PASSING)).toEqual([
      PASSED,
      { name: 'takes a lamp', passed: false, messages: [] },
    ])
  })

  it("is out of the user's reach, and so is `typeTest`", () => {
    const code = `
      import type * as hidden from './hidden-type-test'
      export type Hidden = typeof hidden
      typeTest('mine', () => {})`

    const [typesCheck] = check({ 'solution.ts': code }, `export type Secret = 1`)

    expect(typesCheck.messages.map(({ text }) => text)).toEqual([
      expect.stringContaining("Cannot find module './hidden-type-test'"),
      "Cannot find name 'typeTest'.",
    ])
  })
})

describe("a `react-ts` problem's files", () => {
  const checkReact = (files: FileTexts, hiddenTypeTestSource?: string) =>
    checkTypes({ files, stack: 'react-ts', hiddenTypeTestSource })

  const BADGE = `
    import { useState } from 'react'
    export interface BadgeProps { label: string }
    export function Badge({ label }: BadgeProps) {
      const [count, setCount] = useState(0)
      return <button style={{ position: 'sticky' }} onClick={() => setCount(count + 1)}>{label}</button>
    }`

  it('may use JSX, hooks and each other', () => {
    const files = {
      'App.tsx': `import { Badge } from './Badge'\nexport const App = () => <Badge label="go" />`,
      'Badge.tsx': BADGE,
    }

    expect(checkReact(files)).toEqual([PASSED])
  })

  // The CSS types are csstype's. Without them any value would do.
  it('have the values in a `style` prop checked', () => {
    const files = { 'Badge.tsx': BADGE.replace('sticky', 'sideways') }

    const [{ passed, messages }] = checkReact(files)

    expect(passed).toBe(false)
    expect(messages).toEqual([
      expect.objectContaining({
        file: 'Badge.tsx',
        text: expect.stringMatching(/^Type '"sideways"' is not assignable to type '.*Position/),
      }),
    ])
  })

  it('may use React DOM, which has its own types', () => {
    const code = `
      import { createPortal } from 'react-dom'
      import { createRoot } from 'react-dom/client'
      export const portal = createPortal(<p>go</p>, document.body)
      export const root: number = createRoot(document.body)`

    expect(checkReact({ 'App.tsx': code })[0].messages.map(({ text }) => text)).toEqual([
      "Type 'Root' is not assignable to type 'number'.",
    ])
  })

  it("are the only ones that see React's types, whichever is checked first", () => {
    const files = { 'solution.ts': `import { useState } from 'react'\nexport const state = useState` }
    expect(checkReact(files)).toEqual([PASSED])

    const [{ messages }] = checkTypes({ files, stack: 'ts' })

    expect(messages.map(({ text }) => text)).toEqual([
      "Cannot find module 'react' or its corresponding type declarations.",
    ])
  })

  it('may have a hidden type test that holds JSX', () => {
    const hidden = `
      import { Badge, type BadgeProps } from './Badge'
      typeTest('takes a label', () => { void (<Badge label="go" />) })
      typeTest('needs its label', () => {
        // @ts-expect-error: it has none.
        void (<Badge />)
      })
      typeTest('has a colour', () => { const props: BadgeProps = { label: 'go', colour: 'red' } })`

    expect(checkReact({ 'Badge.tsx': BADGE }, hidden)).toEqual([
      PASSED,
      { name: 'takes a label', passed: true, messages: [] },
      { name: 'needs its label', passed: true, messages: [] },
      { name: 'has a colour', passed: false, messages: [] },
    ])
  })
})

// An import of a type file that is not among them would make its types `any`, without a word. So if
// an upgrade adds a name here, `reactTypes()` in vite.config.ts must serve that file too.
it("has every type file that React's type files name", () => {
  const imports = Object.values(reactTypes).flatMap((text) =>
    Array.from(
      text.matchAll(/^(?:(?:import|export) .*(?:from |require\()|\/\/\/ <reference path=)"(.+)"/gm),
      ([, name]) => name,
    ),
  )

  expect([...new Set(imports)].toSorted()).toEqual(['./', 'csstype', 'global.d.ts', 'react'])
})

describe('checks one after another', () => {
  it('leave nothing behind for the next', () => {
    const good = { 'solution.ts': `export const a: number = 1` }

    expect(check({ 'solution.ts': `export const a: number = 'one'` })[0].passed).toBe(false)
    expect(check(good)).toEqual([PASSED])
  })
})

it('throws when it lacks the libraries, and does not blame the user', () => {
  const input: TypeCheckInput = { files: { 'solution.ts': '' }, stack: 'ts' }

  expect(() => createTypeChecker({})(input)).toThrow(/set up wrong: .*\/lib\..+ not found/)
})

it('lists the names of the blocks, in order, whatever quotes they are in', () => {
  const source = "typeTest('`a` is', () => {})\ntypeTest(`b`, () => {}, 'hint')\nother('c', () => {})"

  expect(typeTestNames(source, 'ts')).toEqual(['`a` is', 'b'])
})

it("lists a `react-ts` problem's blocks past one that holds JSX", () => {
  // Read as plain TypeScript, the apostrophe would open a string, and hide the second block.
  const source = "typeTest('a', () => { void (<p>it's on</p>) })\ntypeTest('b', () => {})"

  expect(typeTestNames(source, 'react-ts')).toEqual(['a', 'b'])
})
