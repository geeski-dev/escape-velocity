# 25: New layout: side panel, editor and bottom panel

**What to build:** Every problem opens in the CoderPad-like layout. The Problem is in a side panel on the left, the editor takes most of the screen, and Console and Test output are two tabs in one full-width bottom panel whose labels say what is in them.

**Blocked by:** 23 (A main menu, a list per pool, and a route per problem (`.scratch/pad-run-ts/issues/`))

**Status:** done

**Runs:** cloud

Spec: `.scratch/pad-react-preview/spec.md`. Sections: What the panels show (Bottom panel); Pad (Layout). User stories: 1 to 10, 15. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [x] Side panel on the left, with a Problem tab. It is built as tabs, because ticket 32 adds Files.
- [x] The editor takes the rest of the width and most of the height. The Preview arrives in ticket 36; until then the editor has its space on every problem.
- [x] A full-width bottom panel has the tabs Console and Test output, with room for a third.
- [x] Run, Debug, Stop and the status stay at the top left.
- [x] The layout is the same at every width. Below 1,200 px of pad width the side panel starts narrower.
- [x] **Tab switching:** the bottom panel switches to Test output when the plan arrives, and to Console on a compile error or a load error. Nothing else switches it.
- [x] **Labels:** Console's tab shows the number of errors when there are any. Test output's shows the passed count, for example "5/8". Both can be read whichever tab is open, and while the panel is collapsed.
- [x] The side panel and the bottom panel each have a collapse button, a real `button` with `aria-expanded` and a name that says what it does. A Run never expands a collapsed panel.
- [x] Mounted-pad tests in Chromium, at 1,182 px and 1,280 px, with the side panel open and collapsed: every panel is visible and there is no horizontal page scroll.
- [x] The bottom panel collapses and comes back, and the editor grows by what was freed, as Monaco measures it.
- [x] Typed code survives every collapse, expand and change of width, and Run uses it. The editor is never remounted by a layout change.
- [x] The tab-switching rule and the label summaries are tested in the run view's Node tests, and the switching in the mounted pad too.
- [x] Ticket 19's layout tests are replaced by tests of the new layout. What they protected (no lost code, no hidden errors, no horizontal scroll) is still tested. The PR body lists each removed test and what replaces it.
- [x] The pad still leaves the window's top 1 px uncovered, and ticket 49's 60-frame test still passes. Nothing opaque covers that line, or the hidden tests' animation frames drop to one a second (D25).
- [x] `GLOSSARY.md` retires "Narrow layout" and "Wide layout" and gains "Side panel" and "Bottom panel".
- [x] **Hand check (the human):** 1,182 px wide, with the side panel open and collapsed. *Moved to the bug bash.*
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Sizes are fixed here. Dragging, and remembering sizes and collapsed panels, is ticket 41. Collapsed state stays in memory until then, as ticket 19 has it.
- The status texts and the Stop rule don't change here; ticket 37 changes them.
- **Sizes:** the side panel is 320 px wide, or 240 px in a pad under 1,200 px. The bottom panel is 30% of the pad's height.
- **Decided while building:**
  - The bottom panel opens on Test output, because "Run to see results" is what a new pad has to say.
  - Pressing a tab of a collapsed bottom panel chooses the tab and leaves the panel collapsed, because the ticket gives expanding to the collapse button alone. The human may want it to expand instead.
  - Test output's label reads "Did not run" when the tests did not, as ticket 19's collapsed header did, so nothing ticket 19 gave is lost.
  - The open tab is kept apart from the Run view, because pressing Run replaces the view and must not switch the tab.
  - Each tab's content stays mounted while its tab is closed. The test helpers therefore read hidden content too, and `Pad.tabs.browser.test.tsx` checks what is really visible.
- **Tests outside ticket 19's files:** no assertion changed. Seven tests in `Pad.browser.test.tsx` open a tab first, and `ProblemPanel.browser.test.tsx` finds the panel another way.
- **Order of work:** the run view's tests were seen failing before the code. The mounted-pad tests were written before the UI but first run after it, so they were checked by breaking the code three ways (no switching, collapse that hides nothing, one fixed side width). Each break failed six or seven tests.
- **Suite time (a cloud VM with 4 cores, so only the 5 s rule applies):** 41.58 s before (40.95, 41.58, 47.43; 722 tests), 43.94 s after (41.41, 43.94, 46.82; 752 tests).
- **Code review.** Fixed:
  - The arrow keys on a tab took Alt, Cmd, Ctrl and Shift combinations from the browser, its Back shortcut included. Real bug.
  - The top row's test runs at 1,000 px again, as ticket 19's did.
  - Three comments, one test constant and one bug-bash row were stale or untrue.
  - The helper that reads the open tab is `bottomTabText`, because `openBottomTab` read like one that opens it.
  - `PanelTab` is no longer exported.

  Skipped:
  - A closed Console isn't announced to a screen reader: its tab's label counts the errors, and no ticket asks for announcements.
  - The helpers read hidden content: needed with tabs, and visibility has its own tests.
  - The editor and the tabbed panel share one line of box classes: two uses.
  - `tabAfterEvent` switches on the event type as `afterEvent` does: they answer different questions.
  - "Test output panel" stays in some comments: `docs/product.md` says it too.
  - A tab pressed while collapsed, "Did not run" and the arrow keys were flagged as not in the spec: the first two are decided above, and tabs are expected to have arrow keys.
