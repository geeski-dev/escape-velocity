# 17: The missing-export rule's remaining holes, and URL imports

**What to build:** Whenever the hidden test imports a name the user's file doesn't export, the Run gives a compile error that names it, however either file is written. Today some ways of writing them still compile and fail at run time. An import of a URL is also a compile error that makes sense to the user.

**Blocked by:** 06

**Status:** needs-triage

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from ticket 06's code review and the review of its PR (spec, "Known gaps"). The open questions below are the human's to settle before it is `ready-for-agent`.

**It must land before feature 2's first problem** (`pad-react-preview`). React components are usually default exports, and a default import is the first case below.

**Known cases:**

These are examples to test, not the whole list: the rule is the outcome above. Each was run on Dec 22 2026 in Node, through this repo's `compile` with esbuild-wasm 0.28.2. Each built with no compile error, and the script then failed with "… is not a function". None was run in the browser, so each is first reproduced through the runner.

How the hidden test imports the file:

- **A default import**, when the user's file exports nothing or is empty. A file that exports only other names is already caught, as "No export named `default`."
- **A namespace import** (`import * as solution`) that reads a missing export, when the user's file exports other names. esbuild warns, but in a third wording that the rule doesn't match ("…because there is no matching export in…", as ticket 06's review reported it). A file that exports nothing or is empty is already caught.

How the user's file is written, when it has no `export` of the name and the hidden test imports it by name:

- **It mentions `module` or `exports`**: it assigns to `module.exports` or `exports`, or only reads `typeof module`.
- **A top-level `this`**, such as `console.log(this)`.
- **A direct `eval`**, such as `eval("1")`.
- **`export = remind`**.

**URL imports:**

The import rule reads a URL as if it were a path or a package. Both cases were run in Node in the same way, from the user's file:

- **`import x from '//esm.sh/left-pad'`** counts as a file path, because it starts with `/`, so the rule skips it. It compiles, then fails at load with "Dynamic require of "//esm.sh/left-pad" is not supported".
- **`import x from 'https://esm.sh/left-pad'`** is rejected, but the message calls the package `https:`: "This problem does not provide the package `https:`."

**Acceptance criteria:**

- [ ] Whenever the hidden test imports a name the user's file doesn't export, the Run gives the missing-export compile error for that name, and no sandbox is made. This holds however the file is written, not only for the known cases.
- [ ] Each known case is first shown through the runner, in Chromium, as a test that fails. If one does not reproduce in the browser, stop and tell the human.
- [ ] A hidden test that imports the default export gives the missing-export compile error when the user's file has no default export: an empty file, one that exports nothing, and one that exports only other names.
- [ ] A hidden test that reads an export from a namespace import gives the missing-export compile error when the user's file lacks that export.
- [ ] A user's file with no exports gives the missing-export compile error for each name the hidden test imports, when it mentions `module` or `exports`, has a top-level `this`, calls `eval` directly, or ends in `export = remind`.
- [ ] Every missing export is reported as ticket 06's are: against `solution.ts`, with no line or column, in the runner's own text, and with no position or text from the hidden test.
- [ ] An import of a URL, with or without `https:` in front, is a compile error at the import's own line and column, and no sandbox is made. Its text names the whole URL, not `https:`.
- [ ] The cases ticket 06 covers still pass unchanged.
- [ ] The spec is updated: the missing-export lines in "Compiler", and the entry in "Known gaps" is removed.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Open questions for the human:**

- **How the rule finds a missing export.** Two routes:
  - Read the user's file's real export list from the compiler, and compare it with what the hidden test imports. The rule then no longer depends on esbuild's messages. How esbuild exposes a file's exports was not looked up.
  - Keep matching esbuild's messages, but by their `id` and not their prose. Ticket 06's review saw no message at all for a default import of an empty file, or for a file that mentions `module` or `exports`. So this route alone may not be able to close them, and it can only ever cover the ways of writing a file that esbuild reports.
- The text for a missing default export. Ticket 06's text is "No export named `remind`."; "No export named `default`." would be accurate and odd.
- The text for a URL import. A starting point: "This problem does not provide `https://esm.sh/left-pad`."
- Should a user's file that sets `module.exports = { remind }`, or ends in `export = { remind }`, count as exporting `remind`? Today both compile and the hidden test's import works (run in Node, as above).

**Notes:**

- From ticket 06's code review: the rule recognises a missing export by the prose of esbuild 0.28.2's two messages (`missingExportName` in `src/runner/importsAndExports.ts`), so an esbuild upgrade that rewords either one silently reopens the hand-check failure from ticket 06. The warning carries `id: "import-is-undefined"`, seen in the browser during ticket 06. The error's `id` was not checked.
- The review also found that a disallowed import whose names are never read compiles, because esbuild drops a TypeScript import nothing uses. It is harmless and is not part of this ticket.
