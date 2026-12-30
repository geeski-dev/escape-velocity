# 39: Preview errors: render, load and start

**What to build:** The Preview is never blank or stuck without a reason. If the app throws while rendering or loading, or never starts, the pane says so, names the file and line, and offers Reload.

**Blocked by:** 38 (The Preview's output in Console, and Cmd+Enter from inside it)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Runtimes (Render errors); Runner interface (New events); Preview pane states. User stories: 48, 87. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] In the preview, the runtime's `react-dom/client` wraps `createRoot`: it passes every option through, reports "preview render error", then calls the file's own `onUncaughtError` if it passed one. In the tests, `react-dom/client` is React's own.
- [ ] A throw on mount and a throw after a click each give exactly one "preview render error" and no "preview uncaught", with and without StrictMode. The file's own handler still runs. A default export rendered with no entry file reports the same way.
- [ ] A render error shows an overlay with the error's message, its file and line, and Reload.
- [ ] An entry file that throws at its top level gives "preview load error". The pane shows the spec's text, the message, the file and line, and Reload. The test rows are already there and stay.
- [ ] The start limit also covers the preview sandbox, counted from "preview starting" and again from each Reload, in an ordinary Run and a Debug Run. When it is reached the sandbox is removed, its later events are ignored, and the pane reads "The preview did not start. Press Reload to try again." with Reload, which starts it.
- [ ] Render errors and load errors also show in Console's Preview group with their frames, count in its label, and don't switch the tab.
- [ ] Each case has a runner test and a mounted-pad test. The pane's states are in the run view's Node tests.
- [ ] `GLOSSARY.md`'s "Start limit" covers the preview sandbox too.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- In a Debug Run the test sandbox is still alive and shares a thread with the Preview. A late timer of the tests that loops or is paused can make the Preview reach its start limit. That is a recorded gap (the spec's "Known gaps"), not a bug to fix here.
