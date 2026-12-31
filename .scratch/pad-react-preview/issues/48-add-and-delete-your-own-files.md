# 48: Add and delete your own files

**What to build:** The user can pull a hook or a component into a file of its own, as they would in an interview, and delete it again.

**Blocked by:** 32 (Editor tabs and the Files tab); 46 (CSS files style the tests and the Preview)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (deletes the user's files)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Pad (Editor tabs and Files, Drafts, Reset). User stories: 23, 24, 26, 29, 31. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The Files tab has a New file control. A valid name opens as an editor tab and appears in Files.
- [ ] A name is refused, with a message that says why, when the file rules refuse it: a folder in it, another extension, nothing or only spaces before its first dot (`..ts`), a declaration file's name (`App.d.ts`, `App.d.css.ts`), a reserved name, a clash with another file ignoring case, or a script whose name without `.ts` or `.tsx` is another script's name or another file's whole name (`App.ts` beside `App.tsx`, `App.css.ts` beside `App.css`).
- [ ] An added file has a delete button with one confirmation. Deleting removes its tab, its draft and its place in the saved list. Starter files have no delete, and no file can be renamed.
- [ ] Added files' names are saved under `escape-velocity:files:<problem ID>`. They and their drafts survive a reload.
- [ ] Reset's confirmation names the added files, for example "This also deletes App.hooks.ts and Card.tsx. Deleted files can't be brought back." After it they are gone. With no added files, it reads as before.
- [ ] An added file that `App.tsx` imports reaches the tests, the Preview, the type rows and Monaco.
- [ ] A hidden test that imports a name the starter doesn't have still fails the missing-export rule.
- [ ] Mounted-pad tests cover adding, each kind of refusal, deleting, a remount and Reset.
- [ ] If ticket 44 is built, New file and Delete follow its rule for Reset: ignored, with the busy cursor, from the start of an ordinary React Run until its tests end. If it isn't, ticket 44 adds them.
- [ ] While a New file or Delete dialog is open, no Run starts, as with Reset's dialog (ticket 12).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
