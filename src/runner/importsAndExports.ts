/**
 * Reads import paths, the hidden test's imports and a file's exports for the
 * compiler's two rules: the import rule and the missing-export rule. No I/O.
 */
import { parse, type AnyNode, type Expression, type Literal, type PrivateIdentifier } from 'acorn'

/**
 * Whether an import names a URL: with no scheme (`//…`), with any scheme and
 * `//` (`https://…`), or with a web scheme and no slashes (`https:…`, `data:…`).
 */
export function isURLImport(importPath: string): boolean {
  // A scheme is a letter, then letters, digits, `+`, `-` or `.` (RFC 3986, section 3.1).
  // `pad:test` and `node:fs` have a scheme's shape but no `//`, and stay packages.
  return /^([a-z][a-z\d+.-]*:)?\/\//i.test(importPath) || /^(https?|data):/i.test(importPath)
}

/** Whether an import names a package, not a file by its relative or absolute path. */
export function isPackageImport(importPath: string): boolean {
  return !importPath.startsWith('.') && !importPath.startsWith('/')
}

/** The package an import path belongs to: `lodash/fp` is in `lodash`, `@scope/name/x` in `@scope/name`. */
export function packageName(importPath: string): string {
  const parts = importPath.split('/')
  return parts.slice(0, importPath.startsWith('@') ? 2 : 1).join('/')
}

/**
 * The names esbuild lists as a file's exports, from its metafile: its input's format
 * and its output's export list, when the file is built as an entry point in the `esm`
 * format. Not all of them need be real: see `namesExportedBy`.
 *
 * The only way to export a name is `export`. esbuild reads a file as CommonJS
 * when it mentions `module` or `exports`, has a top-level `this`, calls `eval`
 * directly, or uses `export =`, and then lists a `default` of its own making.
 * Such a file exports nothing. An empty file has no format, and no exports.
 */
export function exportedNames(format: 'cjs' | 'esm' | undefined, exports: string[]): string[] {
  return format === 'esm' ? exports : []
}

/**
 * The names a built file really exports, read from the code esbuild wrote for it in
 * the `esm` format. The metafile's list can't be used alone: for a TypeScript file it
 * also holds a name the file re-exports from a file that doesn't export it, because
 * esbuild can't tell that name from a type. The code leaves such a name out.
 *
 * esbuild writes a file's exports as lists, `export { a, b as c }`, a default export
 * among them as `x as default`. No other form of export is read.
 */
export function namesExportedBy(code: string): string[] {
  const program = parse(code, { ecmaVersion: 'latest', sourceType: 'module' })
  return program.body.flatMap((statement) =>
    statement.type === 'ExportNamedDeclaration'
      ? statement.specifiers.flatMap(({ exported }) => nameOf(exported) ?? [])
      : [],
  )
}

/**
 * The names a module reads from the module it imports by any of `importPaths`,
 * once each, in the order they first appear. `source` is JavaScript: TypeScript
 * is stripped first.
 */
export function importedNames(source: string, importPaths: readonly string[]): string[] {
  const program = parse(source, { ecmaVersion: 'latest', sourceType: 'module' })
  const names = new Set<string>()
  // The local names of the namespace imports: what is read from each is imported.
  const namespaces = new Set<string>()
  const add = (name: string | undefined) => name !== undefined && names.add(name)

  for (const statement of program.body) {
    if (statement.type !== 'ImportDeclaration') continue
    if (!importPaths.includes(String(statement.source.value))) continue
    for (const specifier of statement.specifiers) {
      if (specifier.type === 'ImportDefaultSpecifier') add('default')
      else if (specifier.type === 'ImportNamespaceSpecifier') namespaces.add(specifier.local.name)
      else add(nameOf(specifier.imported))
    }
  }

  const isNamespace = (node: AnyNode | null | undefined) =>
    node?.type === 'Identifier' && namespaces.has(node.name)

  // Scopes are not followed, so a local variable that shadows a namespace's name is read as it.
  visit(program, (node) => {
    // `solution.remind` and `solution['remind']`.
    if (node.type === 'MemberExpression' && isNamespace(node.object)) {
      add(keyName(node.computed, node.property))
    }
    // `const { remind } = solution`.
    if (node.type === 'VariableDeclarator' && isNamespace(node.init) && node.id.type === 'ObjectPattern') {
      for (const property of node.id.properties) {
        if (property.type !== 'Property') continue
        add(keyName(property.computed, property.key))
      }
    }
  })
  return [...names]
}

/**
 * The name a key reads: `remind` in `solution.remind`, `solution['remind']` and
 * `{ remind }`. A computed key that isn't a string can't be known before it runs.
 */
function keyName(computed: boolean, key: Expression | PrivateIdentifier): string | undefined {
  return computed ? stringValue(key) : nameOf(key)
}

/** The name an identifier or a string spells: `remind` or `'remind me'`. */
function nameOf(node: Expression | PrivateIdentifier | Literal): string | undefined {
  if (node.type === 'Identifier') return node.name
  return stringValue(node)
}

/** The value of a string literal; undefined for anything else, which can't be known before it runs. */
function stringValue(node: Expression | PrivateIdentifier): string | undefined {
  return node.type === 'Literal' && typeof node.value === 'string' ? node.value : undefined
}

/** Calls `onNode` with every node of the tree, parents before their children, in source order. */
function visit(value: unknown, onNode: (node: AnyNode) => void): void {
  if (Array.isArray(value)) {
    for (const item of value) visit(item, onNode)
    return
  }
  if (!isNode(value)) return
  onNode(value)
  for (const child of Object.values(value)) visit(child, onNode)
}

function isNode(value: unknown): value is AnyNode {
  return typeof value === 'object' && value !== null && typeof (value as { type?: unknown }).type === 'string'
}
