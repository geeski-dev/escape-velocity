# 17: The missing-export rule's three remaining holes

**What to build:** A broken contract is caught at compile time whichever way the hidden test imports the user's file, and whatever else the user's file contains. Today three cases still compile and fail at run time.

**Blocked by:** 06

**Status:** needs-triage

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from ticket 06's code review (spec, "Known gaps"). The open questions below are the human's to settle before it is `ready-for-agent`.

**It must land before feature 2's first problem** (`pad-react-preview`). React components are usually default exports, and a default import is the first hole below.

**The three holes:**

Each was found by the review probing esbuild-wasm 0.28.2 in Node with a copy of ticket 06's resolver. None was run in the browser, so each is first reproduced through the runner.

- **A default import.** The hidden test imports the user's file's default export. Against an empty user file, the build succeeds and esbuild gives no warning.
- **A namespace import.** The hidden test imports the whole file under one name and reads an export from it. Against a user file that exports other names, esbuild warns, but in a third wording that the rule doesn't match ("…because there is no matching export in…", as the review reported it).
- **A user's file that mentions `module` or `exports`.** A file with no exports that assigns to `module.exports` or `exports`, or only reads `typeof module`, builds with no warning.

**Acceptance criteria:**

- [ ] Each hole is first shown through the runner, in Chromium, as a test that fails. If one does not reproduce in the browser, stop and tell the human.
- [ ] A hidden test that imports the default export gives the missing-export compile error when the user's file has no default export: an empty file, one that exports nothing, and one that exports only other names.
- [ ] A hidden test that reads an export from a namespace import gives the missing-export compile error when the user's file lacks that export.
- [ ] A user's file with no exports that mentions `module` or `exports` gives the missing-export compile error for each name the hidden test imports.
- [ ] Every case is reported as ticket 06's are: against `solution.ts`, with no line or column, in the runner's own text, and with no position or text from the hidden test.
- [ ] The cases ticket 06 covers still pass unchanged.
- [ ] The spec is updated: the missing-export lines in "Compiler", and the entry in "Known gaps" is removed.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Open questions for the human:**

- **How the rule finds a missing export.** Two routes:
  - Read the user's file's real export list from the compiler, and compare it with what the hidden test imports. The rule then no longer depends on esbuild's messages. How esbuild exposes a file's exports was not looked up.
  - Keep matching esbuild's messages, but by their `id` and not their prose. In the review's probe the default-import and `module`/`exports` cases produced no message at all, so this route alone may not be able to close them.
- The text for a missing default export. Ticket 06's text is "No export named `remind`."; "No export named `default`." would be accurate and odd.
- Should a user's file that sets `module.exports` to an object holding the right name count as exporting it? What that file does today was not run.

**Notes:**

- From ticket 06's code review: the rule recognises a missing export by the prose of esbuild 0.28.2's two messages (`missingExportName` in `src/runner/importsAndExports.ts`), so an esbuild upgrade that rewords either one silently reopens the hand-check failure from ticket 06. The warning carries `id: "import-is-undefined"`, seen in the browser during ticket 06. The error's `id` was not checked.
- The review also found that a disallowed import whose names are never read compiles, because esbuild drops a TypeScript import nothing uses. It is harmless and is not part of this ticket.
