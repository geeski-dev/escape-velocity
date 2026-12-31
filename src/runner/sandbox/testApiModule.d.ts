/**
 * The fixed name a hidden test imports the test API by. Its types are those of
 * the real modules, `testApi.ts` and `reactTestApi.ts`; the compiler maps the name to
 * the copy of them inside the sandbox runtime.
 */
declare module 'pad:test' {
  export const test: typeof import('./testApi').test
  export const expect: typeof import('./testApi').expect
  /**
   * The test's fake clock. For a `react-ts` problem each move runs inside `act`, so React shows what
   * changed only once the move is over. An effect that starts the next timer needs a move of its
   * own: tick three times by a second, not once by three.
   */
  export const clock: typeof import('./testApi').clock

  // For a `react-ts` problem only: the plain runtime has none of these.
  export const act: typeof import('./reactTestApi').act
  export const render: typeof import('./reactTestApi').render
  export const screen: typeof import('./reactTestApi').screen
  export const user: typeof import('./reactTestApi').user
  export const within: typeof import('./reactTestApi').within
}
