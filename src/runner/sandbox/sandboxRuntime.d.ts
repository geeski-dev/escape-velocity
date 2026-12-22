/** The sandbox runtime as one script, built by the `sandbox-runtime` plugin in `vite.config.ts`. */
declare module 'virtual:sandbox-runtime' {
  const source: string
  export default source
}
