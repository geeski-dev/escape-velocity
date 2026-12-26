# 36: The Preview shows the app

**What to build:** Pressing Run on a React problem renders the app in a Preview pane beside the editor, for the user to click around in for as long as they like. If it can't start, the pane says why.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 34 (React in the test sandbox)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Runner interface; Compiler (The preview bundle's entry); Sandboxes; Runtimes; Preview pane states; D15. User stories: 8, 34 to 39, 49, 50, 85, 86. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*The preview sandbox*

- [ ] One compile per Run gives the test bundle and the preview bundle.
- [ ] The preview sandbox is made once the test sandbox says "loaded". It has no cutoff, no clock, no test API and no `allow` attribute.
- [ ] It renders the **entry file**, a normal file that calls `createRoot` from `react-dom/client` itself. With no entry file it renders the first file's default export, in StrictMode, with no props.
- [ ] `react-dom/client` can be imported by any file of a `react-ts` problem without being on its allowed imports. `react-dom` alone still has to be listed.
- [ ] The runner emits "preview starting", "preview started", "preview not started" with its reason, and "preview console". The missing-export rule ignores the entry file.
- [ ] A new Run discards both sandboxes as it starts, before its compile. Nothing more is heard from the old preview, even when the new Run doesn't compile.
- [ ] A file that doesn't compile, throws while loading, is stuck or never starts gives "preview not started" with that reason, and never "preview starting".

*The pane*

- [ ] The Preview sits beside the editor. Below 1,200 px they split 50/50. A `ts` problem has no Preview, and its editor takes the space.
- [ ] It shows, in the spec's words: "Press Run to see the preview." before the first Run and after Reset; "Starting the preview…" from the moment Run is pressed; the app; or the reason it didn't start.
- [ ] Typing without pressing Run leaves it unchanged.
- [ ] An app with `autoFocus` leaves the editor focused after a Run.

*Proof*

- [ ] MADE-UP-REACT-1 gains `main.tsx` as its entry file, which sets the props its app shows.
- [ ] **The React form test for the Preview is kept here:** a real click and a real Enter each fire `onSubmit`, and a form nobody cancels sends no request and leaves the sandbox answering. Ticket 24 already settled the attribute and the policy, so neither changes here.
- [ ] Ticket 25's layout tests now include the Preview, at 1,182 px and 1,280 px.
- [ ] `GLOSSARY.md` gains "Preview sandbox" and "Entry file".
- [ ] D15 is committed once the human approves it. Tickets 37, 39 and 40 finish what it describes.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Still missing after this ticket, on purpose: Reload, Stop and the status texts (37), the app's output in Console (38), what the app throws or a preview that never starts (39), and a stuck app (40). Until ticket 40, a stuck app stays until the next Run.
