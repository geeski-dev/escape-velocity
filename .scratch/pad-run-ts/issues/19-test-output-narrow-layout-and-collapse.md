# 19: Test output rename, narrow layout and collapse buttons

**What to build:** The pad is comfortable in a split-screen window. The "Tests" panel is renamed "Test output", Console sits above it, the pad drops to two columns when it is narrow, and three panels can be collapsed in that narrow layout.

**Blocked by:** 11

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from Grant's hand check of ticket 11 on Dec 23: at 1,000 px the editor was about 439 px wide and line 1 of the JSU-1 starter was clipped. It changes the spec's "Pad" section, and that edit is part of this ticket.

**Why the rename:** "Tests" will later mean the hidden tests themselves, which Orbit will show blurred and let the user reveal. The panel shows their output, not the tests.

**Commit order.** One commit per step, in this order. Steps 1 and 3 change no behaviour.

1. The rename, in docs and code.
2. Console above Test output.
3. Move the layout tests into their own file.
4. The narrow layout.
5. The collapse buttons.

**Acceptance criteria:**

*1. Rename*

- [ ] The panel's title reads "Test output".
- [ ] `GLOSSARY.md` has a **Test output** row: the panel that shows each hidden test's name, its result and the failing assertion. Its "Don't say" column lists "tests panel" and "Tests". The Pad, Runner and Hidden test rows use the new term.
- [ ] "tests panel" becomes "test output panel" in the spec, `docs/product.md`, `docs/question-bank.md` and the open tickets (12 to 17).
- [ ] Code follows: the component and its file, its view type, the `RunView` field and the test helpers. For example `TestsPanel` becomes `TestOutputPanel`.
- [ ] Wording that means the hidden tests themselves is unchanged: "Tests did not run: ...", "5 of 8 passed", `TestRow`, `TestLabel` and the runner's events.
- [ ] History is not rewritten: merged tickets (01 to 11 and 18), `red-team.md`, `docs/kickoff.md` and `docs/archive/` keep the old term. After this step, `git grep -i "tests panel"` finds only those files, the glossary's "Don't say" entry and this ticket.

*2. Console above Test output*

- [ ] In the right column, Console is above Test output. This holds in both layouts.

*3. Layout tests in their own file*

- [ ] The column, width, wrapping and 1,000 px tests move out of `src/pad/Pad.browser.test.tsx` into a new browser test file for layout. Nothing is rewritten on the way; helpers they share with the other tests move to one shared place.

*4. Narrow layout*

- [ ] When the pad is 1,200 px wide or more: three columns, as ticket 11 built them.
- [ ] When the pad is narrower than 1,200 px: two columns. Problem is on the left with its ticket 11 width (about 22%, 220 px minimum). The right column stacks Editor, Console and Test output, top to bottom.
- [ ] In the narrow layout the editor has about 60% of the right column's height, and Console and Test output about 20% each.
- [ ] The switch follows the pad's own width, not the viewport's, so it still works when something sits beside the pad later. Tailwind 4 has container queries built in; add no package.
- [ ] Mounted-pad tests in Chromium, each with no horizontal page scroll and all four panels visible:
  - viewport 1,000 px: two columns, and the editor is at least 700 px wide. This replaces ticket 11's 1,000 px check.
  - viewport 1,182 px (Grant's split screen): two columns.
  - viewport 1,280 px: three columns.
- [ ] **The editor is never remounted by a layout change.** The panels stay in one React tree and CSS alone moves them; there are not two separate layouts. A remount would show the starter again and lose the user's code, because there is no draft until ticket 12.
- [ ] A mounted-pad test in Chromium proves it: type code at 1,280 px, go to 1,182 px and back. At each width the typed code is still in the editor, and Run uses it.
- [ ] Below about 1,000 px the layout is still not designed.
- [ ] The spec's "Pad" section says all of this in place of "Three fixed columns" and "No other responsive work".

*5. Collapse buttons*

- [ ] Collapse buttons exist only in the narrow layout. In the three-column layout there are none and every panel is shown in full.
- [ ] **Problem** collapses to the left: a "<" button in its header shrinks it to a thin strip with a ">" button that brings it back. While it is collapsed the editor's column takes the freed width, and a test checks the editor got wider.
- [ ] **Console** and **Test output** collapse vertically: a button in the header shrinks the panel to its header, and the freed height goes to the editor.
- [ ] A collapsed Test output still shows its summary ("5 of 8 passed") in its header. When the tests did not run, it shows "Did not run".
- [ ] A collapsed Console shows how many errors it holds in its header, for example "1 error", and nothing when there are none. Compile and load errors show only in the Console, so a collapsed one must not hide that they exist.
- [ ] Collapsing and expanding any panel keeps the typed code, and a test checks it.
- [ ] The editor has no collapse button.
- [ ] Each control is a real `button` with `aria-expanded` and a name that says what it does, such as "Collapse Problem". Tests find them by role and name.
- [ ] Colour and font come from the theme tokens only. The arrows are text characters or inline SVG; add no icon package.

*All steps*

- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Defaults Claude chose. Grant can change any of them before the build:**

- Every panel starts expanded when the page loads.
- Collapsed state is kept in memory only. A reload expands everything.
- A Run never expands a collapsed panel, and never collapses one.
- A panel collapsed in the narrow layout shows in full if the pad is widened to three columns, and is collapsed again if the pad is narrowed back.

**Notes:**

- No draggable splitters. Drag to resize is a later ticket (`docs/private/build-notes.md`, "Pad layout").
- A container query measures the container's content box. The pad's root has padding, so check which width "1,200 px" is measured on, and don't write a test at the exact pixel.
- `@monaco-editor/react` turns on Monaco's automatic layout by default, so the editor should re-measure when its box changes. Prove it with the width test in step 5; don't assume it.
- The right column's 280 px minimum never applies once three columns start at 1,200 px, because 30% is already about 350 px there. Ticket 11's review found it can't be pinned by a test. Drop it, or keep it and say in the spec that it is a guard only.
- Ticket 11 left `Pad.browser.test.tsx` at about 830 lines with repeated set-up (mount then wait, the Difficulty/Target/Window literals) and two easily confused helpers, `padConsole` and `consolePanel`. Step 3 is the place to tidy those.
- `Panel.tsx` is shared by every panel. The collapse control belongs there, switched on per panel.
- Ticket 12 changes the same files (`Pad.tsx` and the pad's browser tests). It starts after this ticket merges.
- Hand check before pushing: 1,000 px and 1,182 px wide, with the browser's tab sidebar open.
- In the same check, look at the heights. In an 800 px tall window, 20% gives Test output about 140 px, roughly two of the eight tests. If it feels cramped, try 50/25/25.
