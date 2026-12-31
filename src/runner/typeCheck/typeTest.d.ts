/**
 * What a hidden type test is written with: one call for each type row, at the top level of the file.
 * It never runs. `block` holds type assertions and `@ts-expect-error` lines, and the row fails if
 * anything in it is a type error. `hint` is shown when the row fails, and nothing else is, so it
 * must not give the test away.
 *
 * The type checker puts this file's text above the hidden type test, and nowhere else, so the
 * user's files can't see `typeTest`. The repo's own type-check reads it as it is.
 */
declare function typeTest(name: string, block: () => void, hint?: string): void
