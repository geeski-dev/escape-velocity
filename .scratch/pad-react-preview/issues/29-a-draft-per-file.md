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
