# 06: Import rule and missing-export rule

**What to build:** A broken contract or a package the problem doesn't provide is caught at compile time, with a message that names the export or the package.

**Blocked by:** 05

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The runner takes the problem's allowed imports.
- [ ] A package import is allowed only if it is the test API (in the hidden test only) or is on the allowed list. Anything else is a compile error whose text names the package. No sandbox is created.
- [ ] A user file that exports another name but not the one the hidden test imports gives a compile error.
- [ ] A user file that exports nothing, and an empty user file, each give the same compile error. The runner turns esbuild's "import will always be undefined" warning into it, for any name the hidden test imports from the user's file.
- [ ] That compile error is reported against `solution.ts` with no line or column. Its text is the runner's own and names the export. No position or text from the hidden test is shown.
- [ ] All three user files are fixtures in the runner tests, run against the one-test fixture problem.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- The warning behaviour comes from esbuild's changelog and was not run when the spec was written. If esbuild doesn't warn as described, stop and tell the human.
- From ticket 05's code review, read from the code and not run:
  - The user's file can import the test API. The compiler's resolver (`inMemoryFiles` in `src/runner/compiler.ts`) doesn't look at which file is importing, so `solution.ts` can import `pad:test`, and `./hidden-test` too. The import rule above allows the test API in the hidden test only.
  - `__padTestApi` is visible to user code. It is the parameter that hands the compiled script the test API, so the user's file can read it as a plain name without importing anything. The import rule doesn't close this; it is part of the known gap that user code can forge a pass (O11).
  - A wrong export name is positioned in the hidden test. A user file that exports another name gives esbuild's own compile error today, with a position in `hidden-test.ts`. The missing-export criteria above replace it.
- Checked by hand by the human on Dec 22 2026, in the pad against the one-test fixture problem: a `solution.ts` that exports nothing at all (plain statements, no `remind`) compiled and ran, then printed "failed: reminds once, an hour later — TypeError: (void 0) is not a function". So a file with no exports is not caught at compile time today, unlike a file that exports a different name. The missing-export rule must cover both cases.
