/**
 * TypeScript's own library files that the type check options name, and every one those refer to:
 * file name (`lib.dom.d.ts`) to text. Read from the repo's install by the `type-libraries` plugin
 * in `vite.config.ts`.
 */
declare module 'virtual:type-libraries' {
  const libraries: Record<string, string>
  export default libraries
}

/**
 * The type files of React, React DOM and csstype: each one's path, as if on a disk
 * (`/node_modules/@types/react/index.d.ts`), to its text. Read from the repo's install by the
 * `react-types` plugin in `vite.config.ts`.
 */
declare module 'virtual:react-types' {
  const reactTypes: Record<string, string>
  export default reactTypes
}
