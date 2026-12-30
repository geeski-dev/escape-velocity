# 32: Editor tabs and the Files tab

**What to build:** Every file of a problem is open as an editor tab and listed in the side panel's Files tab. Each keeps its own text, undo history and draft, and Reset puts them all back.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 28 (Made-up problems open at `/made-up`); 29 (A draft per file)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (first parallel wave)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Pad (Editor tabs and Files, Drafts, Reset); Type checker (The editor). User stories: 16 to 19, 25, 27, 29, 30. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Every file is an editor tab, in the manifest's order, always open and with no close button.
- [ ] The side panel's Files tab lists the same files. Clicking one selects its editor tab. Starter files can't be renamed or deleted.
- [ ] Each file has its own Monaco model and undo history: Cmd+Z in one tab never changes another. Its language follows its extension.
- [ ] The editor finds imports between the user's files, so a correct `./Name` import has no underline. Hidden files never reach Monaco.
- [ ] A Run uses the current text of every file.
- [ ] Typing in two files writes two drafts, and remounting the pad shows both.
- [ ] **Reset** asks once, then puts every file back to its starter as an undoable edit and removes the drafts. Cmd+Z in each tab brings that file back.
- [ ] Mounted-pad tests use MADE-UP-TYPES-1. Ticket 12's draft and Reset tests run over two files. JSU-1 has one tab and works as before.
- [ ] `GLOSSARY.md` gains "Files tab" and "Editor tab".
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Adding and deleting files is ticket 48.
