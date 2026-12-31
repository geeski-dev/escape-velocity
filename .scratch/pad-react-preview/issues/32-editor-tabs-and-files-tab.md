# 32: Editor tabs and the Files tab

**What to build:** Every file of a problem is open as an editor tab and listed in the side panel's Files tab. Each keeps its own text, undo history and draft, and Reset puts them all back.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 28 (Made-up problems open at `/made-up`); 29 (A draft per file)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Pad (Editor tabs and Files, Drafts, Reset); Type checker (The editor). User stories: 16 to 19, 25, 27, 29, 30. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [x] Every file is an editor tab, in the manifest's order, always open and with no close button.
- [ ] The side panel's Files tab lists the same files. Clicking one selects its editor tab. Starter files can't be renamed or deleted.
- [x] Each file has its own Monaco model and undo history: Cmd+Z in one tab never changes another. Its language follows its extension.
- [x] The editor finds imports between the user's files, so a correct `./Name` import has no underline. Hidden files never reach Monaco.
- [x] A Run uses the current text of every file.
- [x] Typing in two files writes two drafts, and remounting the pad shows both.
- [x] **Reset** asks once, then puts every file back to its starter as an undoable edit and removes the drafts. Cmd+Z in each tab brings that file back.
- [x] Mounted-pad tests use MADE-UP-TYPES-1. Ticket 12's draft and Reset tests run over two files. JSU-1 has one tab and works as before.
- [x] `GLOSSARY.md` gains "Files tab" and "Editor tab".
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Adding and deleting files is ticket 48.
- **Waiting for the human:** `Pad.tabs.browser.test.tsx`, "has one tab, Problem, which is open", asserts that the side panel's tabs are exactly `['Problem']`. The Files tab makes it fail, and this ticket doesn't name the test, so it needs approval to expect `['Problem', 'Files']`. Until then the Files tab's component is on the branch and the pad doesn't show it. The lines that show it, and their two tests, are in `.scratch/pad-react-preview/32-files-tab.patch`: once approved, `git apply` it, change the test and delete the patch.
- **Decided while building:**
  - Each pad's Monaco models get a folder of their own. Monaco's TypeScript worker tells whether a file changed by its path and version, and every new model starts at version 1, so a second pad's `solution.ts` was checked as the first one's code. `main` gives every pad the same path, so it should have this too (read, not run).
  - Monaco checks a file when the editor shows it (`onlyVisible`), because an edit to another file can change what its imports are. Its worker is told of every file before that. Turning off any of the three settings fails a test.
  - `moduleDetection: force` is set now, though it is on ticket 30's options list: with several models, two files with no import or export would share one scope. Ticket 30 should take it into its list.
  - CSS isn't registered with Monaco. Its language already follows a file's extension, so ticket 46 only has to register CSS. Its import also makes Vite reload the first test run on a warm cache.
  - Clicking an editor tab or a file puts the focus in the code, so that Cmd+Z works at once. The arrow keys leave it on the tabs. In "Try it and decide".
  - Reset's question has its own wording for several files. In "Try it and decide".
  - The storage notice stays while any file's draft is unsaved. Before, saving another file would have hidden it.
  - Reset doesn't discard the Run yet: that is ticket 36's.
- **Suite time (a cloud VM, so only the 5 s rule applies):** 41.8 s before (47.5, 39.0, 41.8; 752 tests), 45.0 s after (45.9, 44.7, 45.0; 770 tests, one failing as above).
- **Code review.** Fixed:
  - The import test didn't cover a fresh page load. It is now the first in its file, and fails without the eager sync.
  - The test of an edit to the other file could pass before Monaco had checked again. It now waits for a new error.
  - Cmd+Z after a Reset put the cursor at the end of a file that wasn't the open one. The open file's was already right.
  - Under `pnpm dev`, a hot reload could reopen the files with old code, and the next key would have saved that over the draft. The files now open with the latest code. Read, not tested: the suite has no hot reload.
  - Cancel, and typing just before a Reset, now run over two files too.
  - Two untrue comments, two duplicated test helpers, one unclear name, and the glossary's two senses of "open".

  Skipped:
  - The test title "an editor labelled solution.ts": its tab still says so.
  - `docs/build-notes.md` says the pad has one file: it is a dated note.
  - Showing a file and then focusing the editor is written in the pad and in the editor: two short uses.
  - The tab row was moved to its own file in the feature's commit: already pushed.
  - Cursor place per file, retrying unsaved drafts and `moduleDetection` were flagged as not asked for: each keeps something from getting worse with several files.
