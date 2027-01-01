# 43: The tests hand focus back

**What to build:** After a Run of a React problem, the user can keep typing where they were. Tests that have finished can't take focus again: in an ordinary Run their sandbox is gone.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 34 (React in the test sandbox)

**Status:** done

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Focus during a Run; Sandboxes (The Preview starts after the tests finish); Run controls and status; D15. User stories: 57, 91. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [x] A Run takes focus only when a test focuses something. A `ts` problem's Run never does.
- [x] The page remembers which element had focus when the Run started. When the tests end, are cut off or are stopped, focus goes back there, but only if the test sandbox still has it, or nothing does because that sandbox was removed. If the user has moved focus themselves, nothing is handed back.
- [x] **An ordinary Run of a `react-ts` problem ends its test sandbox at "tests done":** the runner removes it and clears the cutoff, so "stopped" never follows, and then focus goes back. Its late output is lost, on purpose. A `ts` problem's test sandbox lives on to the cutoff, as today.
- [x] After that the status reads "Tests finished" (wording approved by the human on Dec 26 2026), because no sandbox is listening.
- [x] Before "tests done", the test sandbox waits until an unhandled rejection caused by the last test has been reported. A runner test covers it, on a `react-ts` problem.
- [x] In a Debug Run of a `react-ts` problem the test sandbox lives on, so when "tests done" arrives the page does the spec's three steps at once: hands focus back, sets the test sandbox's iframe to `display: none`, and from then on returns focus at once if the iframe still takes it.
- [x] In a Debug Run, late timers, console output and uncaught errors from the test sandbox still arrive.
- [x] Mounted-pad tests with real input:
  - focus returns to the editor after Cmd+Enter from the editor, and to the Run button after clicking it;
  - after "tests done", a component whose late timers call `focus()`, `showModal()` and `window.focus()` leaves focus where it was, in both kinds of Run, and real typing keeps reaching the editor. The component's late log arrives in the Debug Run, and never in the ordinary one;
  - a `ts` problem's Run takes no focus, and its late output still arrives.
- [x] `GLOSSARY.md`'s "Cutoff" and "Test sandbox" say when a `react-ts` problem's test sandbox ends.
- [x] D15 is committed (approved by the human, 2026-12-30). This is the first ticket that makes part of it true: ending the test sandbox at "tests done" is its narrowing of D11. Tickets 36, 37, 39 and 40 finish what it describes.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Built soon after ticket 34 and before ticket 36,** not at its place in the numbering. Ticket 36 starts the Preview where this one removes the test sandbox. D15 in `DECISIONS.md` holds the decision. Until this lands, every React Run whose tests focus something leaves keyboard focus in the hidden sandbox.
- Pressing Cmd+Enter while the tests hold focus, and what then happens to the remembered place, is ticket 44's.
- **Suite time (a cloud VM, so only the 5 s rule applies):** 50.66 s before (56.97, 50.26, 50.66; 886 tests), 56.00 s after (60.40, 54.19, 56.00; 911 tests). It adds 5.34 s, **over the 5 s limit**, so the work stopped here for the human, **who accepted the extra time** and asked for the pull request. The runs are noisy: two more on almost the same code took 50.70 s and 53.76 s.
  - Measured again in turn, `main` then the branch, three times: 51.12 s for `main` (49.34, 51.12, 54.27) and 55.15 s for the branch (52.37, 55.15, 62.77). That adds 4.03 s. So the real cost is probably about 4 s, close to the limit, and the first figure still stands as measured.
- **Merged with ticket 35** (PR 58, which landed during this ticket), with no conflicts. The full suite, lint and typecheck pass on the two together: 921 tests. The times above are from before that merge.
- **Measured while building (Chromium, Dec 31 2026):**
  - Focus given back inside the window's `blur` handler looks right (`activeElement`), but no typed key reaches the page: 0 of 6. One task later, 6 of 6. So step 3 gives it back in a task of its own. The spec says so now.
  - Without the wait, an unhandled rejection of the last test was lost every time (500 of 500). The wait is for a `<details>` element's `toggle` event, which comes from the same queue: 0 of 500 lost. A first version rejected a promise of its own, and a debugger set to pause on uncaught exceptions stopped there in every Run. The `toggle` wait never paused it. No kept test covers the pause: it needs a debugger attached to the sandbox.
  - A real key that ends a test in an ordinary Run can hang Playwright's `keyboard()`: the sandbox goes while the key is down, and nothing answers the key-up (6 of 30, and 0 of 30 with the sandbox left alone). **For ticket 44:** press such keys in a Debug Run, or end the test some other way.
- **Decided while building:**
  - The runner remembers the focused element and hands focus back (`focusHandback.ts`), because it is what makes and removes the sandbox. A new Run discards the old one first, which hands focus back at once, and then remembers it. So the first place is kept through restarts, as ticket 44 needs.
  - A load error counts as the end of the tests: focus goes back, and the sandbox, which lives on, can't take it again. In an ordinary Run too, so late animation frames of a React file that threw don't fire. Timers, logs and errors still arrive.
  - The wait for rejections is in both runtimes. A `ts` problem's "tests done" comes a moment later, and nothing else changes for it.
  - Stop doesn't take focus when it is clicked. Otherwise focus went with the button when it disappeared, and typing went nowhere.
  - The older status texts keep "Sandbox": ticket 37 changes them.
- **Existing tests changed: how five start, none of their assertions.** Each now starts a Debug Run, whose sandbox outlives its tests:
  - `runner.react.browser.test.ts`: "is gone once its test is over"; "is on while the tests run, and off once they are done".
  - `runner.testSandbox.browser.test.ts`: "may take focus for a `react-ts` problem only"; "sends nothing when nobody cancels the submit, and stays the same document"; "runs the form's submit handler on Enter" (for the hang above).
- **Not checked:** a Debug Run with DevTools focused. It is in the bug bash.
- **Code review findings, decided by the agent:**
  - Fixed: a real click on Stop lost focus.
  - Fixed: the mounted-pad tests didn't show that the tests had taken focus. They now check that the focus test passed.
  - Fixed: the component's late timers could start before its test ended. They now start from the test's last act.
  - Fixed: nothing tested "tests done" arriving before the page knows the sandbox has focus. It does, and works.
  - Fixed: comments on Stop, on the yield before each test, on "types" and on load errors that were no longer true, and the glossary's "Test sandbox".
  - Fixed: an unclear name, `takeFrom`, and a table of the two kinds of Run written out twice.
  - Skipped: the test of `display: none` checks how and not what. The spec names it as a step.
  - Skipped: one field in place of `debug` and `endsWithTests`. Ticket 37 reworks these statuses.
  - Skipped: an options object for `startSandbox`. It is private and has one caller.
  - Skipped: a new name for `untilThePageHasHeard`. Its comment now covers both uses.
- **Bug review on the pull request (0 serious, 1 minor):**
  - Fixed: the wait before "tests done" paused DevTools in the runner's own code when it was set to pause on uncaught exceptions.
