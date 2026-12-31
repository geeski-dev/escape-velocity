# 38: The Preview's output in Console, and Cmd+Enter from inside it

**What to build:** What the app logs, and any error it doesn't catch, appears in Console as the user clicks around. Cmd+Enter runs the code from inside the Preview too.

**Blocked by:** 37 (Reload, Stop and the status texts)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: What the panels show (Bottom panel); Runner interface (New events); Focus during a Run (The preview). User stories: 7, 45 to 47, 51. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The app's console output is its own "Preview" group in Console, after the Run's output, live as the user clicks.
- [ ] An uncaught error or unhandled rejection in the app emits "preview uncaught". It shows in that group with frames in the user's files, and counts in Console's tab label. A runner test covers an error thrown in a click handler, at a known line in a second file.
- [ ] No preview event ever switches the bottom panel's tab.
- [ ] The preview has its own cap of 1,000 console calls, counted from each Run or Reload. At the cap it shows one notice, then nothing.
- [ ] Cmd+Enter and Ctrl+Enter pressed inside the Preview start a Run. A mounted-pad test clicks into the Preview and presses the keys, both with real input.
- [ ] A mounted-pad test really clicks in the app and sees its log in the Preview group.
- [ ] The Preview group and its cap notice are in the run view's Node tests.
- [ ] A Run started with Cmd+Enter inside the Preview moves focus to the editor at once, and the editor is the place focus goes back to. The test above also types when that Run ends, and the keys reach the editor: once with tests that never take focus, and once with a Run that doesn't compile.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Render errors, load errors and a preview that never starts are ticket 39's.
