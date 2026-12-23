# 14: Stack frames in your file

**What to build:** A runtime error tells the user where to look. Every stack frame in the user's file is shown as `solution.ts:line:column`, and frames from the hidden test and the runner are hidden.

**Blocked by:** 09, 13

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add @jridgewell/trace-mapping@0.3.31`.

**Acceptance criteria:**

- [ ] The compiler produces a source map, and the page maps positions in the compiled script back to the user's file with `@jridgewell/trace-mapping`.
- [ ] Every frame in the user's file is shown, in stack order, as `solution.ts:line:column`. Frames in the hidden test and the runner are dropped.
- [ ] This applies to: load errors, errors thrown inside a test, uncaught errors from timer callbacks, unhandled promise rejections, and an Error logged as a console call's only argument.
- [ ] A failed assertion shows no frames.
- [ ] The raw stack text never reaches a listener and is never shown.
- [ ] The test output panel shows a failed test's frames after its message and detail. The console shows frames under its error entries.
- [ ] Through the runner: an error thrown at a known line in user code, in a test, in a timer callback and in a rejected promise, and an Error logged on its own, each report that line in `solution.ts` and no other file.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- Only Chromium's stack format is parsed.
