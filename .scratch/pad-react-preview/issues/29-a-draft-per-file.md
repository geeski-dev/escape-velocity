# 29: A draft per file

**What to build:** Each of a problem's files keeps its own draft, and the JSU-1 draft saved before this feature still opens.

**Blocked by:** 26 (Problem folders and the files list)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Pad (Drafts); D16. User stories: 27, 28. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Each file's draft is saved under `escape-velocity:draft:<problem ID>/<file name>`.
- [ ] **Migration:** when a problem has no new keys and the old `escape-velocity:draft:<problem ID>` exists, its text is copied to the problem's single file. The old key is removed only once the copy is saved.
- [ ] The rule is the pure **draft migration** module, with Node tests for: an old key moves; existing new keys win; no old key does nothing; the old key stays when the copy could not be saved.
- [ ] A mounted-pad test opens a saved old-format JSU-1 draft as JSU-1's code. The new key then holds it and the old one is gone.
- [ ] Reset removes the drafts of all the problem's files.
- [ ] Storage that throws is handled as ticket 12 does: nothing throws, the pad says so, and a Run still works.
- [ ] `GLOSSARY.md`'s "Draft" becomes per file.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- The pad still edits one file. Ticket 32 shows two files writing two keys.
- **Reset removes the old key too.** When an old draft can't be copied (storage is full), it stays under the old key. A Reset that left it there would bring it back the next time the pad opened. A mounted-pad test covers this with storage that is really full.
- **An old draft left beside newer ones is ignored, not deleted,** until a Reset.
- **Suite time (a cloud VM with 4 cores, so only the 5 s rule applies):** 46.04 s before (42.20, 46.04, 47.35; 672 tests), 45.47 s after (45.32, 45.47, 46.00; 684 tests). The difference is within the noise.
- **Code review verdicts (the human, Dec 28 2026).** Fixed:
  - What the pad opens with has one named type, `OpenedDrafts`.
  - The draft store says `fileNames`, as the pad does, and the migration says `oldDraftFile`.
  - Two tests now check that an old draft beside newer ones is left alone.

  Skipped: the migration saves and removes through functions handed to it, so it isn't strictly pure; one test checks both the failed copy and the Reset after it; and if the copy saves but removing the old key fails, the pad says the draft isn't being saved until the next edit.
