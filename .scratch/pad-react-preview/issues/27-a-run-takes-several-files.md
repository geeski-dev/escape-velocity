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
