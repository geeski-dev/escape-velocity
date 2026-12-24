# 17: The missing-export rule's remaining holes, and URL imports

**What to build:** Whenever the hidden test imports a name the user's file doesn't export, the Run gives a compile error that names it, however either file is written. Today some ways of writing them still compile and fail at run time. An import of a URL is also a compile error that makes sense to the user.

**Blocked by:** 06

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from ticket 06's code review and the review of its PR (spec, "Known gaps"). Its open questions were settled by Grant on Dec 23 2026. The answers are under "Decided" below and are folded into the criteria.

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
- [ ] A hidden test that imports the default export gives the missing-export compile error when the user's file has no default export: an empty file, one that exports nothing, and one that exports only other names. Its text is "No default export."
- [ ] A hidden test that reads an export from a namespace import gives the missing-export compile error when the user's file lacks that export.
- [ ] A user's file with no exports gives the missing-export compile error for each name the hidden test imports, when it mentions `module` or `exports`, has a top-level `this`, calls `eval` directly, or ends in `export = remind`.
- [ ] The rule reads the user's file's real export list from the compiler and compares it with what the hidden test imports. It no longer matches the prose of esbuild's messages.
- [ ] The only way to export a name is `export`. A file that sets `module.exports = { remind }`, or ends in `export = { remind }`, does not export `remind` and gives the missing-export compile error, though today both compile and run.
- [ ] Every missing export is reported as ticket 06's are: against `solution.ts`, with no line or column, in the runner's own text, and with no position or text from the hidden test.
- [ ] The runner's own messages use no backticks, because the pad's console shows text as written. "No export named debounce." and "This problem does not provide the package lodash." replace the backticked forms in the code, its tests and the spec.
- [ ] When every compile error of a Run is a missing export, the test output panel reads "Tests did not run: your file is missing an export the tests import. The console names it." The status stays "Did not compile". A compile error says whether it is a missing export, and the Run view goes by that, never by the error's text.
- [ ] An import of a URL, with or without `https:` in front, is a compile error at the import's own line and column, and no sandbox is made. Its text is "Imports from a URL are not allowed: " followed by the URL as the user wrote it.
- [ ] The cases ticket 06 covers still pass, changed only by the wording above.
- [ ] The spec is updated: the missing-export lines in "Compiler", and the entry in "Known gaps" is removed.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Decided (Grant, Dec 23 2026):**

- **How the rule finds a missing export:** from the file's real export list, not from esbuild's messages. How esbuild exposes a file's exports was not looked up, so look it up first.
  - **Stop-and-tell.** If esbuild can't give a file's export list, stop and tell the human before choosing another route.
- **`module.exports` and `export =`:** neither counts as exporting a name. One clear rule: use `export`.
- **A missing default export:** "No default export."
- **A URL import:** "Imports from a URL are not allowed: " and the URL.
- **No backticks in the runner's own messages.** Seen in the ticket 13 demo: the pad's console showed "solution.ts: No export named `debounce`." with the backticks as typed.
- **"Did not compile" for valid code that lacks an export:** the status stays, and the test output panel's line says an export is missing. Seen in the same demo: with the function commented out, the panel said the code did not compile, which read as untrue.
- **Namespace reads the rule follows (Dec 24 2026, after the PR's code review):** `solution.x`, `solution['x']` and `const { x } = solution`. Every other read from a namespace import is left in the spec's "Known gaps", because hidden tests import by name or by default. This limits the first and fourth criteria above.
- **What the URL rule covers (Dec 24 2026, after the PR's code review):** also a `data:` URL, and `http:` or `https:` with no slashes, such as `https:esm.sh/left-pad`.

**Notes:**

- From ticket 06's code review: the rule recognises a missing export by the prose of esbuild 0.28.2's two messages (`missingExportName` in `src/runner/importsAndExports.ts`), so an esbuild upgrade that rewords either one silently reopens the hand-check failure from ticket 06. The warning carries `id: "import-is-undefined"`, seen in the browser during ticket 06. The error's `id` was not checked.
- The review also found that a disallowed import whose names are never read compiles, because esbuild drops a TypeScript import nothing uses. It is harmless and is not part of this ticket.
- Top-level code in a file that lacks an export never runs, because no sandbox is made. That is by design; the new test output line is what tells the user why.
- Tickets 13 and 14 are merged. A compile error still shows in the console as `solution.ts: ` and the text, and has no frames.
