/**
 * The type checker's core: turns the user's files and the hidden type test into the type rows, with
 * the repo's own TypeScript (DECISIONS.md D18). No I/O: whoever makes one gives it the library
 * files. It is never given the hidden runtime test. The app runs it in `worker.ts`.
 */
import ts from 'typescript'
import { HIDDEN_TYPE_TEST_FILE, isScript, resolveImport } from '../fileRules'
import { isPackageImport } from '../importsAndExports'
import type { FileTexts, TypeMessage, TypeRow } from '../runner'
import { TYPE_CHECK_OPTIONS } from './typeCheckOptions'
import { TYPES_CHECK } from './typesCheckRow'
import typeTestDeclaration from './typeTest.d.ts?raw'

export interface TypeCheckInput {
  /** The user's files. "Types check" lists their errors in this order. */
  files: FileTexts
  /** The source of the problem's hidden type test, or null when it has none. */
  hiddenTypeTestSource: string | null
}

/** Returns the type rows: "Types check", then one for each block of the hidden type test. */
export type TypeChecker = (input: TypeCheckInput) => TypeRow[]

/** Where the checker's files are, on a disk that exists only in the host below. */
const USER_FOLDER = '/user/'
const LIBRARY_FOLDER = '/libraries/'

/**
 * Makes a type checker from TypeScript's library files, name to text. It keeps them parsed from one
 * check to the next, which is most of a check's work, so make one and use it again.
 */
export function createTypeChecker(libraries: FileTexts): TypeChecker {
  const { options } = ts.convertCompilerOptionsFromJson(TYPE_CHECK_OPTIONS, USER_FOLDER)
  const parsedLibraries = new Map<string, ts.SourceFile>()

  return ({ files, hiddenTypeTestSource }) => {
    const scripts = Object.keys(files).filter(isScript)
    const texts: FileTexts = { ...files }
    if (hiddenTypeTestSource !== null) {
      // The declaration goes in the file itself, so that the user's files can't see `typeTest`.
      texts[HIDDEN_TYPE_TEST_FILE] = `${typeTestDeclaration}\n${hiddenTypeTestSource}`
    }
    const textAt = (path: string): string | undefined =>
      path.startsWith(LIBRARY_FOLDER)
        ? libraries[path.slice(LIBRARY_FOLDER.length)]
        : texts[path.slice(USER_FOLDER.length)]

    const host: ts.CompilerHost = {
      getSourceFile(path, languageVersion) {
        const parsed = parsedLibraries.get(path)
        if (parsed) return parsed
        const text = textAt(path)
        if (text === undefined) return undefined
        const file = ts.createSourceFile(path, text, languageVersion)
        if (path.startsWith(LIBRARY_FOLDER)) parsedLibraries.set(path, file)
        return file
      },
      // By the pad's own file rules, as the compiler does, and only among the user's files.
      resolveModuleNameLiterals: (imports) =>
        imports.map(({ text: importPath }) => {
          const found = isPackageImport(importPath) ? null : resolveImport(importPath, scripts)
          if (!found || !('file' in found)) return { resolvedModule: undefined }
          const extension = found.file.endsWith('.tsx') ? ts.Extension.Tsx : ts.Extension.Ts
          return { resolvedModule: { resolvedFileName: USER_FOLDER + found.file, extension } }
        }),
      fileExists: (path) => textAt(path) !== undefined,
      readFile: textAt,
      getDefaultLibFileName: ts.getDefaultLibFileName,
      getDefaultLibLocation: () => LIBRARY_FOLDER,
      getCurrentDirectory: () => USER_FOLDER,
      getCanonicalFileName: (path) => path,
      useCaseSensitiveFileNames: () => true,
      getNewLine: () => '\n',
      writeFile: () => {},
    }
    const program = ts.createProgram({
      rootNames: Object.keys(texts).filter(isScript).map((name) => USER_FOLDER + name),
      options,
      host,
    })

    // Not the user's doing: the checker itself is set up wrong, so its rows would mean nothing.
    const [setUpError] = program.getOptionsDiagnostics()
    if (setUpError) throw new Error(`The type checker is set up wrong: ${textOf(setUpError)}`)

    const messages = scripts.flatMap((name) =>
      errorsIn(program, name).map((error) => messageFor(name, error)),
    )
    const typesCheck: TypeRow = { name: TYPES_CHECK, passed: messages.length === 0, messages }
    if (hiddenTypeTestSource === null) return [typesCheck]
    return [typesCheck, ...blockRows(program)]
  }
}

/** The names of a hidden type test's blocks, in order. */
export function typeTestNames(hiddenTypeTestSource: string): string[] {
  const file = ts.createSourceFile(HIDDEN_TYPE_TEST_FILE, hiddenTypeTestSource, ts.ScriptTarget.Latest)
  return blocksOf(file).map(({ name }) => name)
}

const sourceFile = (program: ts.Program, name: string) => program.getSourceFile(USER_FOLDER + name)!

function errorsIn(program: ts.Program, name: string): readonly ts.Diagnostic[] {
  const file = sourceFile(program, name)
  const syntaxErrors = program.getSyntacticDiagnostics(file)
  // As `tsc` does: what the types are, in a file that can't be read, is noise.
  return syntaxErrors.length > 0 ? syntaxErrors : program.getSemanticDiagnostics(file)
}

const textOf = ({ messageText }: ts.Diagnostic) => ts.flattenDiagnosticMessageText(messageText, '\n')

function messageFor(name: string, error: ts.Diagnostic): TypeMessage {
  const { line, character } = ts.getLineAndCharacterOfPosition(error.file!, error.start!)
  return { file: name, position: { line: line + 1, column: character + 1 }, text: textOf(error) }
}

/**
 * A row for each block of the hidden type test. A block fails when an error is inside it, an unused
 * `@ts-expect-error` included. The row says nothing of the error: TypeScript's text repeats the
 * hidden file's names and values.
 */
function blockRows(program: ts.Program): TypeRow[] {
  const blocks = blocksOf(sourceFile(program, HIDDEN_TYPE_TEST_FILE))
  const errors = errorsIn(program, HIDDEN_TYPE_TEST_FILE)
  const isIn = ({ start, end }: Block, error: ts.Diagnostic) =>
    error.start! >= start && error.start! < end
  // An error outside every block, such as an import of a type the user's file lacks, leaves types
  // that fit anything, and a block would pass on them. So it fails them all.
  const isLoaded = errors.every((error) => blocks.some((block) => isIn(block, error)))
  return blocks.map((block) => {
    const passed = isLoaded && !errors.some((error) => isIn(block, error))
    const showsHint = !passed && block.hint !== null
    return {
      name: block.name,
      passed,
      messages: showsHint ? [{ file: null, position: null, text: block.hint! }] : [],
    }
  })
}

/** One `typeTest('name', () => { ... }, 'hint')` call, and where it is in its file. */
interface Block {
  name: string
  hint: string | null
  start: number
  end: number
}

/** The `typeTest` calls at the top level of a file, in order. */
function blocksOf(file: ts.SourceFile): Block[] {
  return file.statements.flatMap((statement) => {
    if (!ts.isExpressionStatement(statement) || !ts.isCallExpression(statement.expression)) return []
    const { expression: called, arguments: given } = statement.expression
    if (!ts.isIdentifier(called) || called.text !== 'typeTest') return []
    const [name, , hint] = given
    if (!name || !ts.isStringLiteralLike(name)) return []
    return {
      name: name.text,
      hint: hint && ts.isStringLiteralLike(hint) ? hint.text : null,
      start: statement.getStart(file),
      end: statement.end,
    }
  })
}
