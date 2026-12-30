# 43: The tests hand focus back

**What to build:** After a Run of a React problem, the user can keep typing where they were. Tests that have finished can't take focus again: in an ordinary Run their sandbox is gone.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 34 (React in the test sandbox)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Focus during a Run; Sandboxes (The Preview starts after the tests finish); Run controls and status; D15. User stories: 57, 91. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A Run takes focus only when a test focuses something. A `ts` problem's Run never does.
- [ ] The page remembers which element had focus when the Run started. When the tests end, are cut off or are stopped, focus goes back there, but only if the test sandbox still has it, or nothing does because that sandbox was removed. If the user has moved focus themselves, nothing is handed back.
- [ ] **An ordinary Run of a `react-ts` problem ends its test sandbox at "tests done":** the runner removes it and clears the cutoff, so "stopped" never follows, and then focus goes back. Its late output is lost, on purpose. A `ts` problem's test sandbox lives on to the cutoff, as today.
- [ ] After that the status reads "Tests finished" (wording approved by the human on Dec 26 2026), because no sandbox is listening.
- [ ] Before "tests done", the test sandbox waits until an unhandled rejection caused by the last test has been reported. A runner test covers it, on a `react-ts` problem.
- [ ] In a Debug Run of a `react-ts` problem the test sandbox lives on, so when "tests done" arrives the page does the spec's three steps at once: hands focus back, sets the test sandbox's iframe to `display: none`, and from then on returns focus at once if the iframe still takes it.
- [ ] In a Debug Run, late timers, console output and uncaught errors from the test sandbox still arrive.
- [ ] Mounted-pad tests with real input:
  - focus returns to the editor after Cmd+Enter from the editor, and to the Run button after clicking it;
  - after "tests done", a component whose late timers call `focus()`, `showModal()` and `window.focus()` leaves focus where it was, in both kinds of Run, and real typing keeps reaching the editor. The component's late log arrives in the Debug Run, and never in the ordinary one;
  - a `ts` problem's Run takes no focus, and its late output still arrives.
- [ ] `GLOSSARY.md`'s "Cutoff" and "Test sandbox" say when a `react-ts` problem's test sandbox ends.
- [ ] D15 is committed once the human approves it. This is the first ticket that makes part of it true: ending the test sandbox at "tests done" is its narrowing of D11. Tickets 36, 37, 39 and 40 finish what it describes.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Built soon after ticket 34 and before ticket 36,** not at its place in the numbering. Ticket 36 starts the Preview where this one removes the test sandbox. D15's draft in the spec holds the decision; this ticket commits it. Until this lands, every React Run whose tests focus something leaves keyboard focus in the hidden sandbox.
- Pressing Cmd+Enter while the tests hold focus, and what then happens to the remembered place, is ticket 44's.
