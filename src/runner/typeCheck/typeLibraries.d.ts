/**
 * TypeScript's own library files that the type check options name, and every one those refer to:
 * file name (`lib.dom.d.ts`) to text. Read from the repo's install by the `type-libraries` plugin
 * in `vite.config.ts`.
 */
declare module 'virtual:type-libraries' {
  const libraries: Record<string, string>
  export default libraries
}
