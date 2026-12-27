# 27: A Run takes several files

**What to build:** The user's files import each other as they do in a real project, and every error names the file it is in.

**Blocked by:** 26 (Problem folders and the files list)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Runner interface; Compiler; Stack frames. User stories: 20, 21, 32. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Run takes the user's files, name to text, in place of one piece of code. The pad sends every file of its problem: the first from the editor, the others from their starters until ticket 32 gives each a tab.
- [ ] `./Name` and `./Name.ext` resolve to a file in the set, from user files and from the hidden test. The rule is in the pure file rules module, with Node tests.
- [ ] An import of a file that isn't there is a compile error: "There is no file named X." A folder or `../` import is a compile error too. Each is reported against the file that holds the import.
- [ ] The missing-export rule covers each user file the hidden test imports, and reports against that file. Re-exports count.
- [ ] Compile errors and stack frames name the file and its place, for example `helpers.ts:3:9`. Frames in the hidden test, the runtime or a package are still left out.
- [ ] Runner tests use a made-up problem with several `.ts` files: both import forms, a re-export, a missing export in the second file, an unknown file, a folder import and a `../` import, and an error thrown at a known line in the second file.
- [ ] JSU-1's results are unchanged.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- `.tsx` and React arrive in ticket 34, `.css` in ticket 46.
- **Suite time:** 22.69 s before (22.67, 22.69, 23.10; 606 tests), 23.23 s after the review's fixes (23.00, 23.23, 24.00; 667 tests). It adds 0.54 s. Before the fixes, nine runs each had medians of 23.02 s (base) and 23.66 s (653 tests).
- **One run of twelve failed, on a test this ticket didn't touch (Dec 27 2026).** `runner.testSandbox.browser.test.ts`, "has real focus, layout, frames and observers in a 900 by 600 window": its last hidden test, the observer with no root, never reported, and the Run stopped at the cutoff. It was the second of nine runs before the review's fixes; the three runs after them passed. The base commit passed nine of nine. That test's hidden test imports no user file, so its compile does the same work as before. A guess: more browser tests make the suite a little busier, and that case is sensitive to timing (ticket 24's placement table). Twelve runs can't show whether this ticket made it likelier. The failed run's output is in `docs/private/trace-tools/failures/ticket-27-run-2-of-9.txt`.
- **Wording the spec doesn't give.** A folder import says "Imports from a folder are not allowed: ./lib/units", and a `../` import "Imports from outside the problem's files are not allowed: ../units", after the URL rule's "Imports from a URL are not allowed: …". An absolute path counts as a folder import. In "There is no file named X.", X is the import without its `./`.
- **Two tests changed because the ticket reverses what they pinned** (`runner.importsAndExports.browser.test.ts`):
  - The hidden test importing `./solution.ts` used to be "Could not resolve". It now resolves, and the test says so.
  - A user's file importing `./hidden-test` used to get esbuild's "Could not resolve". It now gets "There is no file named hidden-test."
- **The runner's made-up problem is written in its test file** (`runner.severalFiles.browser.test.ts`), three `.ts` files as text, so each test can swap one file. A mounted-pad test uses a second made-up problem of two files to show that the second file's starter reaches the Run.
- **Loaders are unchanged:** every file is still read as TypeScript, until tickets 34 and 46.
- **Code review verdicts (the human, Dec 27 2026): fix everything.** Fixed:
  - **A re-export of a name the other file lacks passed the missing-export rule.** esbuild's metafile lists such a name, the bundle compiled, and the test failed with "ReferenceError: triple2 is not defined". The rule now reads a file's real exports from the code esbuild writes for it. The error says "No export named triple: it is re-exported from a file that does not export it."
  - esbuild's own texts named a file as `"pad:helpers.ts"`. They now say `"helpers.ts"`.
  - A compile error with no place names no file. It used to name `solution.ts`. A Node test covers it (`compileError.test.ts`): turning esbuild's message into a compile error is now a pure module.
  - The unknown-file, folder and `../` errors are also tested from the hidden test.
  - A name's case must match: `./app` doesn't find `App.tsx`. Kept, because a project on a disk that tells them apart behaves so. The spec's "Compiler" section and its "File rules" test list now say so.
  - The pad sends the files in the files list's order, so missing-export errors come in that order. It sent them in the starter's order.
  - The compiler's two esbuild plugins are one, so no check depends on which plugin runs first.
  - Names and wording: `resolveImport` (was `importedFile`), `foundAs` (was `importNames`), `buildName` for `pad:` plus a file's name, `files` for the test helpers' parameter, one home and one comment for `FileTexts` (`runner.ts`), and no "set" for a problem's files in what this ticket wrote.
  - `padOnProblem` mounts a pad on another problem, so no test passes the default runner to reach a later parameter.
  - The failed run's output is kept (above).

  Not changed: the one-time edits to the tests' hand-built Run inputs (the review's "shotgun surgery"), which have nothing left to fix.
- **Still open, in the spec's "Known gaps":** a user's file that reads a name through another user's file's empty re-export compiles, and throws a `ReferenceError` when the name is called. The rule only covers what the hidden test imports.
- `GLOSSARY.md`: "File rules" also says what a relative import may name.
- **Proposed D24, for the human to approve. Not in `DECISIONS.md` yet.**

  > ## D24 — The missing-export rule runs per user file and reads real exports from the build's code
  > - **Date / status:** 2026-12-27 / proposed
  > - **Decision:** the rule covers each user file the hidden test imports names from. Those files are the entry points of one build, in the esm format and without the hidden test, which also holds whatever user files they import. A file's exports are the names in the code esbuild writes for it, read with acorn, among those the metafile lists. The metafile still says when a file is CommonJS. A name the metafile lists and the code doesn't export gets "No export named X: it is re-exported from a file that does not export it." This narrows D10: "builds the user's file alone", "takes its export list from esbuild's metafile" and "`./solution`" no longer hold. The rest of D10 stands.
  > - **Why:** ticket 27. A Run takes several files (D16), and a hidden test imports more than one. For a TypeScript file the metafile also lists a name re-exported from a file that lacks it, because esbuild can't tell it from a type. The bundle then compiled, and the test failed with a `ReferenceError` on a name esbuild made up. Seen with esbuild-wasm 0.28.2 on Dec 27 2026.
  > - **Cost:** one acorn parse per imported user file per Run. The rule relies on esbuild writing a file's exports as `export { … }` lists; if an upgrade changes that, every Run reports missing exports and JSU-1's tests fail. A user's file that reads a name through another file's empty re-export still compiles and throws when the name is called (the spec's "Known gaps").
  > - **Rejected alternative:** `verbatimModuleSyntax` in the build's TypeScript options (tried: the metafile and the build were unchanged); following re-exports through the files with acorn (a second linker beside esbuild's); loading the user's files as JavaScript so that esbuild reports the re-export (a type re-exported without `type` is legal under the pad's type options, and would become an error).
  > - **Revisit when:** esbuild's metafile leaves out a re-export that finds nothing, or a user file's empty re-export needs a compile error too.
