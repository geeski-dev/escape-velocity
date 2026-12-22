# 12: Draft and Reset

**What to build:** A reload keeps the user's code. The draft is saved on every edit and restored on return, and "Reset to starter" asks for confirmation inside the page before it puts the starter back.

**Blocked by:** 10

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The draft is written to `localStorage` on every edit, under one key per problem ID.
- [ ] On load the pad shows the saved draft if one exists, including an empty one, and the starter otherwise.
- [ ] "Reset to starter" asks for confirmation inside the page, with no browser dialog. On confirm it puts the starter in the editor and removes the saved draft. On cancel nothing changes.
- [ ] If storage is unavailable or full, the pad keeps working and shows a small notice that the draft isn't being saved.
- [ ] Test results and console output are not kept across a reload.
- [ ] Mounted-pad tests in Chromium, driving the pad and not the draft store alone: typing writes the draft under JSU-1's key; mounting again shows it; Reset, once confirmed, shows the starter and removes the key; when storage throws on read and on write, the pad shows its notice and a Run still works.
- [ ] **This ticket owns the smoke test, both halves.** Mount the pad, press Run on the starter and see eight failed rows. Mount again with the reference solution saved as the draft, press Run and see eight passed rows.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- The 1,000 px check is a separate test owned by ticket 11.
