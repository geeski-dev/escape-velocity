# 44: Typing and clicks can't change a result

**What to build:** While the tests hold focus, nothing the user types or clicks can change a result. Buttons and tabs still work, and Cmd+Enter starts a new Run.

**Blocked by:** 32 (Editor tabs and the Files tab); 33 (Click a location to open it); 37 (Reload, Stop and the status texts); 43 (The tests hand focus back)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Focus during a Run (Dropped input, The shield); Styling the app. User stories: 58 to 61, 64. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*In the test sandbox*

- [ ] It drops every trusted keyboard, pointer, mouse, wheel, touch, input, clipboard and drag event. Events from user-event still work.
- [ ] Cmd+Enter and Ctrl+Enter are passed to the page and start a new Run.
- [ ] Restarting that way, however many times, keeps the first remembered place. Focus goes back there when the last of those Runs ends in any way, a compile error included.

*On the page, in an ordinary Run, from when the tests take focus until they end, are cut off or are stopped*

- [ ] A transparent shield with a busy cursor covers the editor. The Preview pane needs none: no app is alive while the tests run.
- [ ] Everywhere else, the Preview pane included, a click moves no focus and starts no text selection, but buttons and tabs still respond. Stop isn't on show then, so a click on Run stands for the buttons.
- [ ] Clicking an editor tab or a file in Files switches the file and moves no focus.
- [ ] **Reset and error locations** are ignored too, with the busy cursor, because a dialog or the editor would take the focus. This starts earlier than the shield: from the start of an ordinary React Run, not from when a test takes focus. If ticket 48 is built, New file and Delete join them. If it isn't, ticket 48 adds them.
- [ ] A dialog already open when a Run starts is closed first, as Cancel does.
- [ ] A Debug Run has no shield and blocks no clicks. A `ts` problem's Run never shows the shield and never drops a key.

*Proof, with real input only*

- [ ] While a made-up test holds focus on an input and waits on a real timer, real typing doesn't change the input and the test passes.
- [ ] The spec's list under "Focus during a Run" in the mounted-pad tests is covered: the editor, the Preview pane, the cursor over the editor, Run, a bottom-panel tab, Reset (before a test takes focus and after, and with its dialog already open), an error location, a drag in the side panel, Cmd+Enter twice, a click on the editor and on Stop in a Debug Run, and typing during a `ts` problem's Run.
- [ ] Ticket 24's plain-form Enter test, in `src/runner/runner.testSandbox.browser.test.ts`, now asserts that a real Enter in the test sandbox is dropped and submits nothing. Its click test is unchanged.
- [ ] **Hand check:** paste, drag and wheel into the test sandbox during a Run change nothing. Clicks can't reach it: ticket 24 made it ignore the pointer, and keeps a test of that.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- A test that dispatches its own events proves nothing here, because they are untrusted. None is written.
- **Ticket 24's plain-form test presses a real Enter in the test sandbox,** in `src/runner/runner.testSandbox.browser.test.ts`. Dropping real keys breaks it on purpose, so this ticket changes it to assert the opposite (decided by the human, Dec 26 2026). The test is changed, not removed. "Enter submits" stays proven by user-event in the test sandbox (ticket 34) and by a real key in the Preview (ticket 36).
