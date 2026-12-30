# 45: Focus-left and tab-hidden notices

**What to build:** When focus leaves the tests, or the tab is hidden while they run, a notice above the rows says so and names the test that was running, so a false failure is never a mystery.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 42 (`rng`, `frames(n)` and tests that really scroll)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Focus during a Run (Focus left, Tab hidden). User stories: 62, 63, 90. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The runner emits "focus left" when the test sandbox's window gets a trusted blur between the plan and "tests done", with the name of the test in progress, or none.
- [ ] The runner emits "tab hidden", at most once per Run, when the tab is hidden between the plan and "tests done", or already is when the plan arrives.
- [ ] Each shows as a notice above the rows in Test output, in the spec's exact words, for an ordinary Run and a Debug Run. With no test in progress it says "during this Run". If both show, tab hidden comes first.
- [ ] The focus notice never says what took the focus.
- [ ] The run view's Node tests cover all four wordings, with and without a test name, and the order.
- [ ] Runner tests: with the sandbox's visibility stubbed to hidden during a test, "tab hidden" arrives once with that test's name; in a Debug Run, a real click on the page outside the sandbox gives "focus left" with that test's name.
- [ ] A mounted-pad test clicks the editor during a Debug Run, with real input, and sees the Debug notice with the test's name.
- [ ] **Hand checks:**
  - In an ordinary Run with a focus test waiting, switch to another app. The notice names the test.
  - In a Run whose test waits on `frames(n)`, switch to another browser tab and come back. The tab-hidden notice names the test, in an ordinary Run and in a Debug Run.
  - In a Debug Run, click into DevTools during a test. The Debug notice shows.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- The human approved the tab-hidden wording on Dec 26 2026, and the focus-left wording in the grill.
