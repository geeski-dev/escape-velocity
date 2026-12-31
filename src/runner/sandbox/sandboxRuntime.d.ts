/** The plain runtime as one script, built by the `sandbox-runtime` plugin in `vite.config.ts`. */
declare module 'virtual:sandbox-runtime' {
  const source: string
  export default source
}

/** The React runtime, built the same way. */
declare module 'virtual:react-sandbox-runtime' {
  const source: string
  export default source
}
