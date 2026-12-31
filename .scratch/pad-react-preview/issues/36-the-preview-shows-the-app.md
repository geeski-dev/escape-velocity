# 36: The Preview shows the app

**What to build:** Pressing Run on a React problem renders the app in a Preview pane beside the editor, for the user to click around in for as long as they like. The app starts once the tests have finished. If it can't start, the pane says why.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 34 (React in the test sandbox); 43 (The tests hand focus back)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (the first time the Preview shows the app)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Runner interface; Compiler (The preview bundle's entry); Sandboxes; Runtimes; Preview pane states; D15. User stories: 8, 34 to 39, 49, 50, 85, 86, 92. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*The preview sandbox*

- [ ] One compile per Run gives the test bundle and the preview bundle.
- [ ] The preview sandbox is made once the tests finish: at "tests done", or at the cutoff when a test hung after "loaded". Nothing of the app runs before that. It has no cutoff, no clock, no test API and no `allow` attribute.
- [ ] It renders the **entry file**, a normal file that calls `createRoot` from `react-dom/client` itself. With no entry file it renders the first file's default export, in StrictMode, with no props.
- [ ] `react-dom/client` can be imported by any file of a `react-ts` problem without being on its allowed imports. `react-dom` alone still has to be listed.
- [ ] The Preview keeps the browser's normal scrollbars, on its page and in any element that scrolls. The runtime hides them in the test sandbox alone (D25). A test says so.
- [ ] The runner emits "preview starting", "preview started", "preview not started" with its reason, and "preview console". The missing-export rule ignores the entry file.
- [ ] **In an ordinary Run only one sandbox is ever on the page.** The test sandbox is removed before the preview sandbox is added, never after: added first, it would share the old one's process and wait for its loop to end.
- [ ] **In a Debug Run** the Preview starts at "tests done" too, and a test that is paused or hangs holds it back. The test sandbox stays alive beside it until the Run is discarded, and the two share a thread (the spec's "Known gaps").
- [ ] A new Run discards whichever sandboxes are alive as it starts, before its compile. Nothing more is heard from the old preview, even when the new Run doesn't compile.
- [ ] A file that doesn't compile, throws while loading, is stuck while loading or never starts gives "preview not started" with that reason, and never "preview starting".

*The pane*

- [ ] The Preview sits beside the editor. Below 1,200 px they split 50/50. A `ts` problem has no Preview, and its editor takes the space.
- [ ] It shows, in the spec's words: "Press Run to see the preview." before the first Run and after Reset; "The preview starts when the tests finish." from the moment Run is pressed until they do (wording approved by the human on Dec 26 2026); "Starting the preview…" from then until the app is there; the app; or the reason it didn't start.
- [ ] Typing without pressing Run leaves it unchanged.
- [ ] An app with `autoFocus` leaves the editor focused after a Run.

*Proof*

- [ ] Runner tests: "tests done", "preview starting" and "preview started" come in that order, with never more than one sandbox on the page in an ordinary Run; a hung test gives "stopped", then a Preview that starts at once though the test's loop is still going; in a Debug Run there is no preview event while a test waits.
- [ ] A mounted-pad test sees the pane's text while a test waits, then the app.
- [ ] MADE-UP-REACT-1 gains `main.tsx` as its entry file, which sets the props its app shows.
- [ ] **The React form test for the Preview is kept here:** a real click and a real Enter each fire `onSubmit`, and a form nobody cancels sends no request and leaves the sandbox answering. Ticket 24 already settled the attribute and the policy, so neither changes here.
- [ ] Ticket 25's layout tests now include the Preview, at 1,182 px and 1,280 px.
- [ ] `GLOSSARY.md` gains "Preview sandbox" and "Entry file".
- [ ] **Reset** discards the current Run, on every problem, during its tests or after. (Ticket 44 later ignores Reset during an ordinary React Run's tests.) Test output, Console, both labels and the status go back to how they were before the first Run. A mounted-pad test does it with a live app and finds the preview sandbox gone from the page, and one does it during a `ts` problem's Run. A type check still running ends with its Run (ticket 30).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **D15 is already committed** (2026-12-30). Ticket 43 is the first that makes part of it true. This ticket and tickets 37, 39 and 40 finish what it describes.
- Still missing after this ticket, on purpose: Reload, Stop and the status texts (37), the app's output in Console (38), what the app throws or a preview that never starts (39), and a stuck app (40). Until ticket 40, a stuck app stays until the next Run.
