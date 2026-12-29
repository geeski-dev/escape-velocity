# 16: A Debug Run with no cutoff and a Stop button

**What to build:** The user can hold a breakpoint for as long as they like. A Debug Run starts the sandbox with no cutoff, and a Stop button removes it when the user is done. On an ordinary Run, the status at the cutoff no longer describes a pause as a file that did not finish loading.

**Blocked by:** 09

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from the breakpoint check of Dec 22 2026 (spec, "Known gaps"). Its open questions were settled by Grant on Dec 24 2026. The answers are under "Decided" below and are folded into the criteria.

**Acceptance criteria:**

- [ ] The runner can start a Run with no cutoff. Its sandbox lives until the Run is discarded, and it never emits "stopped". The default cutoff stays the one named constant, 5,000 ms.
- [ ] The pad has a second button next to Run, labelled "Debug", that starts a Debug Run. It has no keyboard shortcut; Cmd+Enter and Ctrl+Enter still start an ordinary Run. A Debug Run compiles and executes exactly as a Run does; only the cutoff differs.
- [ ] While a Debug Run's sandbox is alive, and only then, the pad shows a Stop button. Pressing it removes the sandbox at once, and the status reads "Stopped by you".
- [ ] Through the runner: `while (true) {}` in a Run with no cutoff leaves the page responsive, and discarding the Run removes its sandbox.
  - Note: the test uses a loop that ends 1.5 s after load (`getStuck()`), because an endless one spins a core for about 10 s after its sandbox is removed (ticket 15). The literal case is covered by the hand check.
- [ ] Starting any Run discards a Debug Run, as it discards a Run today.
- [ ] The status during a Debug Run reads "Debug Run: no cutoff. Press Stop to end it."
- [ ] On an ordinary Run, the status for a stop with no "loaded" and no "load error" reads "Stopped after 5 s: your file was still running or paused". It covers a pause in the debugger too, because the page can't tell the two apart: both leave the sandbox silent.
- [ ] In the test output panel, the test in progress is labelled "running", in any Run. Rows still waiting their turn stay without a label.
- [ ] When the user stops a Debug Run before its tests are done, the test in progress is labelled "stopped" and the later ones "not run". The panel gets no extra line.
- [ ] The row label "timed out" becomes "cut off", in the code, its tests and the spec. `GLOSSARY.md`'s Cutoff entry says not to say "timeout", and the glossary wins.
- [ ] The spec is updated: the status table, the cutoff lines in "Runner interface" and "Sandbox", and the breakpoint entry in "Known gaps". `GLOSSARY.md` gains "Debug Run", the approved name. "Known gaps" also records that a Debug Run pauses inside a script that holds the hidden test's source, so DevTools can show the tests.
- [ ] Manual check, done by the human with DevTools open: in a Debug Run, pause on `debugger;` for longer than 5 seconds, then resume. The file finishes, its logs show, and Stop then removes the sandbox.
  - Then Debug Run a file with `while (true) {}` at the top level. The page stays responsive, Stop shows "Stopped by you", and a normal Run of good code then reports.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Decided (Grant, Dec 24 2026):**

- **The control:** a second button next to Run, labelled "Debug". Not a switch, because a switch left on would give every Run no cutoff. No keyboard shortcut for now.
- **The name:** "Debug Run", added to `GLOSSARY.md`.
- **Stop** shows only during a Debug Run. An ordinary Run ends itself within 5 seconds.
- **The three status texts:**
  - A live Debug Run: "Debug Run: no cutoff. Press Stop to end it."
  - A Run the user stopped: "Stopped by you"
  - At the cutoff, with nothing from the sandbox: "Stopped after 5 s: your file was still running or paused"
- **A row while its test runs:** "running" on the test in progress. Rows still waiting stay blank. The blank panel between pressing Run and the plan arriving is left as it is, and stays in "Known gaps".
- **A Debug Run stopped before the tests are done:** no extra panel line. The test in progress is "stopped", later ones "not run".
- **"timed out" against the glossary:** the glossary wins. The label becomes "cut off".
- **Debugging without reading the hidden tests:** accepted as a known gap. DevTools can always open the compiled script, so this is an honour rule. Whether Ascension offers a Debug Run at all is decided in `modes-timer` (feature 5, with O5).

**Notes:**

- What the check found: at 5 s the sandbox was removed while paused, DevTools went to "Not paused", and the status read "Stopped after 5 s: your file did not finish loading".
- The logs lost before a pause are ticket 15's job, not this one's.
- Blocked by 09 because the status logic moves into the Run view there.
- A Debug Run with an infinite loop spins until Stop or the next Run. The page stays responsive, but nothing ends it on its own.
- **A stopped Debug Run leaves a process behind for about 10 s**, as any removed sandbox does, and it keeps a core busy for that time if its file was looping. Measured on Dec 23 and 24 2026; see ticket 15's Notes. Not this ticket's to fix.
- **The scripts in `scripts/measure/trace-tools/leak/` wait for the pad's old status text**, "Stopped after 5 s: your file did not finish loading". Update them to the new text in this ticket. That folder is git-ignored, so the change is not committed; say in the PR body that it was made.
- **Seen in ticket 14's hand check:** DevTools names the compiled script `pad-run.js`, and every error there links to it. One click shows the hidden test's code. This is the gap the last "Decided" answer accepts.
- **Not this ticket:** the Sources tab shows compiled code, such as `var` where the user wrote `const`, not the user's own TypeScript. Giving DevTools a source map of the user's file in a Debug Run would be a later ticket.
- **Ticket 21 changes what this ticket builds on.** "started" now comes from the sandbox when it is alive, the cutoff counts from it, and a start limit ends a Run whose sandbox never comes up ("did not start"). A Debug Run has no cutoff but keeps the start limit. Read ticket 21 and the spec's "Runner interface" before starting.
- In the narrow layout the Debug and Stop buttons sit in the same top row as Run.
