# 26: Problem folders and the files list

**What to build:** A problem is a folder of real files under their real names, listed in its manifest, and a test checks every problem against the same rules. JSU-1 moves to the new format and works exactly as before. After this ticket the content skill can rely on the file format.

**Blocked by:** 23 (A main menu, a list per pool, and a route per problem (`.scratch/pad-run-ts/issues/`))

**Status:** done

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Problem data; D16; Config changes. User stories: 76, 79 to 81. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A problem folder holds a starter folder and a reference folder with the same real file names, and one folder per wrong solution holding only the files it changes. Every other file of a wrong solution comes from the reference solution.
- [ ] The manifest gains **files** (the names, in tab order), **entry file** (or none) and **tailwind**. The last two are for `react-ts` only. Nothing reads them yet.
- [ ] The pure **file rules** module says which names a file may have: flat, `.ts`, `.tsx` or `.css`, never `.d.ts`, not reserved, and not clashing with another name on the list. The spec's "Adding files" gives the clash rules. Node tests cover the accepted and refused names in the spec's "File rules" list.
- [ ] JSU-1's starter, reference solution and wrong solutions move to the new folders. Its files list is `solution.ts`. Its hidden test is unchanged.
- [ ] JSU-1's reference solution passes all eight tests, each wrong solution fails exactly its set, and the starter fails all eight, as before.
- [ ] A Node test runs every rule under the spec's "Problem data" over every problem, except the rules about hidden type tests, which are ticket 30's. Each rule is shown to fail on a clearly marked made-up manifest that breaks it.
- [ ] **Ask first (config):** the ESLint and TypeScript patterns that keep starters out of lint and type-checking (D3) move to the starter folders. Reference and wrong-solution folders are checked as today's files are.
- [ ] `docs/question-bank.md` §0.1 lists the new manifest fields, and its "Reserved fields" line about starter files changes to match.
- [ ] D16 is committed once the human approves it.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- The pad still shows one editor, and a Run still takes one file. Ticket 27 changes the Run, ticket 29 the drafts and ticket 32 the editor.
- The one part of the format still to come is the hidden type test, in ticket 30.
- **Suite time:** 22.30 s before (22.28, 22.30, 22.50; 533 tests), 22.60 s after (22.48, 22.60, 22.74; 597 tests). It adds 0.30 s.
- **Config changed; approved by the human, Dec 26 2026.** The starter pattern in `eslint.config.js` and `tsconfig.app.json` is now `src/problems/*/starter/**`. Nothing else in either file changed.
- **The hidden test type-checks through a one-line re-export (the human, Dec 26 2026).** The hidden test imports `./solution`, which `tsc` looks for beside it, and the reference solution is now a folder down. `src/problems/JSU-1/solution.ts` re-exports it. A problem needs one such file for each file its hidden test imports, and `export *` leaves out a default export, which needs a line of its own. Tried in a throwaway project and turned down: one shared `rootDirs` list, which resolved one problem's import to another problem's file.
- **Not covered yet:** a wrong solution's file that imports a file it doesn't change has no such file beside it, so `tsc` won't find it. Ticket 30 decides whether the type checker's core replaces the re-export and covers this too.
- **Code review verdicts (the human, Dec 26 2026).** Fixed:
  - The rule messages say what is wrong, not what the rule is.
  - A wrong solution that `wrongSolutions/index.ts` doesn't list breaks a rule, since no test would run it.
  - A made-up folder on disk, `src/problems/MADE-UP-NESTED`, keeps the check that a nested file is seen.
  - JSU-1's own unique-names check is gone: the general rule covers it.
  - Two kinds of name are refused beyond the spec's first wording: `App.css.ts` beside `App.css`, and `App.d.css.ts`. The spec now says so.
  - A `ts` problem may not allow any package that only the React runtime provides. They are one list in `src/problems/problemDataErrors.ts`.
  - `GLOSSARY.md` gains "Files list" and "File rules". "Entry file" is ticket 36's.

  Skipped: two small helpers that both trim paths, and `fileRules.ts` holding two of the compiler's names.
- **Four scripts in `scripts/measure/trace-tools/`** (git-ignored at the time, in `docs/private/`) read JSU-1's reference solution by path and now use the new one. They were not run.
- **Review of PR 29: verdicts (the human, Dec 27 2026).** Fixed:
  - The spec's "Problem data" list and D16 record the one-line re-export, marked temporary. Ticket 30 has the decision as a checkbox.
  - A wrong solution's file with the same text as the reference solution's breaks a rule, so "only the files it changes" is checked.
  - Ticket 28 builds the step that lays a wrong solution over the reference solution, as a checkbox there. It also has a note that its made-up folders will change the check that the folders on disk are exactly `PROBLEMS`.
  - A Node test (`src/problems/problemFolders.test.ts`) fails if any file but a test imports `problemFolders.ts`, which loads every reference solution. A test, not a lint rule, so no config changed. It reads import paths, so it would not see a glob that matches the file.
  - The record of name to text is `FileTexts`, and a wrong solution's own files are its `changed`. `files` is always the manifest's list of names.
  - A name with nothing, or only spaces, before its first dot is refused (`..ts`, ` .ts`).
  - The spec's story 26, its "File rules" test list and ticket 48 name every refusal the code makes. The spec's "Problem data" list names `wrongSolutions/index.ts` and `testNames.ts`.
  - `GLOSSARY.md`: "starter files" are the files in the starter folder, and still not a name for the files list.

  Skipped: the React package list typed out in the rules and in their test, the three spellings of "the first file's starter text", and the PR body's nits.
- **Suite time after the review's fixes:** 23.24 s (23.23, 23.24, 23.36; 606 tests), 0.94 s over this ticket's "before". A single run of the PR's head the same day, before the fixes, took 23.29 s (597 tests), so most of the gap to 22.60 s is probably the machine and not the nine new tests. That is a guess.
