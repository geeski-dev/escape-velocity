# 33: Click a location to open it

**What to build:** Clicking a place such as `App.tsx:12:5` in an error opens that file at that line, ready to type.

**Blocked by:** 30 (Type rows in Test output); 32 (Editor tabs and the Files tab)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Stack frames (Click to open). User stories: 33. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A stack frame in Console or Test output, a compile error's place and a type row's place are each a real `button`.
- [ ] Clicking one selects that file's editor tab, puts the cursor on that line and focuses the editor.
- [ ] A place with no line, such as a missing export's, selects the file's tab.
- [ ] Mounted-pad tests click a frame, a compile error's place and a type error's place, each in a file whose tab is not showing, and check the tab, the cursor's line and focus.
- [ ] The text shown doesn't change, only that it can be clicked.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
