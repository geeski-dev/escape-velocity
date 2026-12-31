import { createRequire } from 'node:module'
import ts from 'typescript'
import { expect, it } from 'vitest'
import { TYPE_CHECK_OPTIONS } from '../runner/typeCheck/typeCheckOptions'
import { MONACO_TYPE_OPTIONS } from './monacoTypeOptions'

type ConvertOptions = typeof ts.convertCompilerOptionsFromJson

// Monaco's own TypeScript. Node loads it, not Vite, which would take seconds to transform its 9 MB.
const { typescript: monacos } = createRequire(import.meta.url)(
  'monaco-editor/languages/features/typescript/lib/typescriptServices.js',
) as { typescript: { convertCompilerOptionsFromJson: ConvertOptions } }

// A number that means one thing to TypeScript 6.0.3 and another to Monaco's 5.9.3 would make the
// editor's underlines and the type rows disagree without a word.
it("gives the editor the type check options, as TypeScript's and Monaco's own compilers read them", () => {
  const readBy = (convert: ConvertOptions) => convert(TYPE_CHECK_OPTIONS, '/')

  expect(readBy(ts.convertCompilerOptionsFromJson).errors).toEqual([])
  expect(MONACO_TYPE_OPTIONS).toEqual(readBy(ts.convertCompilerOptionsFromJson).options)
  expect(MONACO_TYPE_OPTIONS).toEqual(readBy(monacos.convertCompilerOptionsFromJson).options)
})
