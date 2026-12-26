# 37: Reload, Stop and the status texts

**What to build:** The user can restart the app without running the tests again, and end everything with one button. The status always says which sandbox it means.

**Blocked by:** 36 (The Preview shows the app)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Runner interface (Reload); Run controls and status; Preview pane states. User stories: 40, 44. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] **Reload** discards the preview sandbox and starts a fresh one from the last Run's compile. It doesn't compile, doesn't use the editor's current text and runs no tests. The button is there whenever there is a last Run to reload.
- [ ] **Stop** shows whenever a sandbox with no cutoff is alive: a Debug Run's test sandbox, or any Run's preview. A `ts` problem's ordinary Run never shows it.
- [ ] Pressing Stop removes both sandboxes at once. The test in progress reads "stopped", later ones "not run", the status "Stopped by you", and the pane "Stopped. Press Run to see the preview."
- [ ] The three status texts that say "sandbox" now say "test sandbox", for every problem. Feature 1's tests that assert them change with them.
- [ ] While a preview is alive in an ordinary Run, the status ends "· Preview live: press Stop to end it." If type rows are pending, "· checking types" comes before it.
- [ ] The run view's Node tests cover every row of the spec's status table, and when Stop shows.
- [ ] Runner tests: Reload after the editor's text changed logs the old value and runs no tests; events from a preview discarded by Stop or Reload are ignored.
- [ ] Mounted-pad tests: Reload restarts the app; Stop's message; when Stop shows, on a `ts` and a `react-ts` problem.
- [ ] The scripts in `docs/private/trace-tools/` that wait for the old status texts are updated. The folder is git-ignored, so say so in the PR body.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
