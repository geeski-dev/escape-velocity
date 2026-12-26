# 43: The tests hand focus back

**What to build:** After a Run of a React problem, the user can keep typing where they were. Tests that have finished can't take focus again.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 34 (React in the test sandbox)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Focus during a Run. User stories: 57, 91. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A Run takes focus only when a test focuses something. A `ts` problem's Run never does.
- [ ] The page remembers which element had focus when the Run started. When the tests end, are cut off or are stopped, focus goes back there, but only if the test sandbox still has it, or nothing does because that sandbox was removed. If the user has moved focus themselves, nothing is handed back.
- [ ] When "tests done" arrives on a `react-ts` problem, in an ordinary Run and a Debug Run, the page does the spec's three steps at once: hands focus back, sets the test sandbox's iframe to `display: none`, and from then on returns focus at once if the iframe still takes it.
- [ ] Late timers, console output and uncaught errors from the test sandbox still arrive.
- [ ] Mounted-pad tests with real input:
  - focus returns to the editor after Cmd+Enter from the editor, and to the Run button after clicking it;
  - after "tests done", a component whose late timers call `focus()`, `showModal()` and `window.focus()` leaves focus where it was, in both kinds of Run, real typing keeps reaching the editor, and the component's late log still arrives;
  - a `ts` problem's Run takes no focus.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Built soon after ticket 34,** not at its place in the numbering. Until this lands, every React Run whose tests focus something leaves keyboard focus in the hidden sandbox.
- Pressing Cmd+Enter while the tests hold focus, and what then happens to the remembered place, is ticket 44's.
