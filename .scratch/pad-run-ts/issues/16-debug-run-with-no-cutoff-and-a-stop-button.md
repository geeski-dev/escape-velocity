# 16: A debug Run with no cutoff and a Stop button

**What to build:** The user can hold a breakpoint for as long as they like. A debug Run starts the sandbox with no cutoff, and a Stop button removes it when the user is done. On an ordinary Run, the status at the cutoff no longer describes a pause as a file that did not finish loading.

**Blocked by:** 09

**Status:** needs-triage

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from the breakpoint check of Dec 22 2026 (spec, "Known gaps"). The open questions below are the human's to settle before it is `ready-for-agent`.

**Acceptance criteria:**

- [ ] The runner can start a Run with no cutoff. Its sandbox lives until the Run is discarded, and it never emits "stopped". The default cutoff stays the one named constant, 5,000 ms.
- [ ] The pad has a control that starts a debug Run. A debug Run compiles and executes exactly as a Run does; only the cutoff differs.
- [ ] While a debug Run's sandbox is alive, the pad shows a Stop button. Pressing it removes the sandbox at once, and the status says the user stopped it.
- [ ] Through the runner: `while (true) {}` in a Run with no cutoff leaves the page responsive, and discarding the Run removes its sandbox.
- [ ] Starting any Run discards a debug Run, as it discards a Run today.
- [ ] The status during a debug Run says there is no cutoff and how to end it.
- [ ] On an ordinary Run, the status for a stop with no "loaded" and no "load error" no longer reads only "your file did not finish loading". It also covers a pause in the debugger, because the page can't tell the two apart: both leave the sandbox silent.
- [ ] The spec is updated: the status table, the cutoff lines in "Runner interface" and "Sandbox", and the breakpoint entry in "Known gaps". `GLOSSARY.md` gains the new term once the human has approved its name.
- [ ] Manual check, done by the human with DevTools open: in a debug Run, pause on `debugger;` for longer than 5 seconds, then resume. The file finishes, its logs show, and Stop then removes the sandbox.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Open questions for the human:**

- The control: a second button next to Run, or a switch that changes what Run does? Does it get a keyboard shortcut?
- The name. "Debug Run" is this ticket's working name and is not in `GLOSSARY.md`.
- Is Stop shown only during a debug Run, or during every Run?
- The wording of the three status texts: a live debug Run, a Run the user stopped, and the corrected text at the cutoff. A starting point for the last: "Stopped after 5 s: your file was still running or paused".
- What should a row of the test output panel show while its test is running or waiting its turn? Today it has no label, and the panel is blank between pressing Run and the plan arriving (spec, "Known gaps").
- Does the test output panel need its own line for a debug Run the user stopped before the tests were done?
- The row label "timed out" (spec, "What the panels show") conflicts with `GLOSSARY.md`, whose Cutoff entry says not to say "timeout". Which wins: does the label change, or does the glossary allow it?
- How does the user debug without reading the hidden tests? A debug Run pauses inside a script that contains the hidden test's source, so the Sources tab can show the tests.

**Notes:**

- What the check found: at 5 s the sandbox was removed while paused, DevTools went to "Not paused", and the status read "Stopped after 5 s: your file did not finish loading".
- The logs lost before a pause are ticket 15's job, not this one's.
- Blocked by 09 because the status logic moves into the Run view there.
- A debug Run with an infinite loop spins until Stop or the next Run. The page stays responsive, but nothing ends it on its own.
