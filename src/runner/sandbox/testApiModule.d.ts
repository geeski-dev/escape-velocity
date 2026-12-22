/**
 * The fixed name a hidden test imports the test API by. Its types are those of
 * the real module, `testApi.ts`; the compiler maps the name to the copy of that
 * module inside the sandbox runtime.
 */
declare module 'pad:test' {
  export const test: typeof import('./testApi').test
  export const expect: typeof import('./testApi').expect
  export const clock: typeof import('./testApi').clock
}
