# 25: New layout: side panel, editor and bottom panel

**What to build:** Every problem opens in the CoderPad-like layout. The Problem is in a side panel on the left, the editor takes most of the screen, and Console and Test output are two tabs in one full-width bottom panel whose labels say what is in them.

**Blocked by:** 23 (A main menu, a list per pool, and a route per problem (`.scratch/pad-run-ts/issues/`))

**Status:** ready-for-agent

**Runs:** cloud

Spec: `.scratch/pad-react-preview/spec.md`. Sections: What the panels show (Bottom panel); Pad (Layout). User stories: 1 to 10, 15. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Side panel on the left, with a Problem tab. It is built as tabs, because ticket 32 adds Files.
- [ ] The editor takes the rest of the width and most of the height. The Preview arrives in ticket 36; until then the editor has its space on every problem.
- [ ] A full-width bottom panel has the tabs Console and Test output, with room for a third.
- [ ] Run, Debug, Stop and the status stay at the top left.
- [ ] The layout is the same at every width. Below 1,200 px of pad width the side panel starts narrower.
- [ ] **Tab switching:** the bottom panel switches to Test output when the plan arrives, and to Console on a compile error or a load error. Nothing else switches it.
- [ ] **Labels:** Console's tab shows the number of errors when there are any. Test output's shows the passed count, for example "5/8". Both can be read whichever tab is open, and while the panel is collapsed.
- [ ] The side panel and the bottom panel each have a collapse button, a real `button` with `aria-expanded` and a name that says what it does. A Run never expands a collapsed panel.
- [ ] Mounted-pad tests in Chromium, at 1,182 px and 1,280 px, with the side panel open and collapsed: every panel is visible and there is no horizontal page scroll.
- [ ] The bottom panel collapses and comes back, and the editor grows by what was freed, as Monaco measures it.
- [ ] Typed code survives every collapse, expand and change of width, and Run uses it. The editor is never remounted by a layout change.
- [ ] The tab-switching rule and the label summaries are tested in the run view's Node tests, and the switching in the mounted pad too.
- [ ] Ticket 19's layout tests are replaced by tests of the new layout. What they protected (no lost code, no hidden errors, no horizontal scroll) is still tested. The PR body lists each removed test and what replaces it.
- [ ] The pad still leaves the window's top 1 px uncovered, and ticket 49's 60-frame test still passes. Nothing opaque covers that line, or the hidden tests' animation frames drop to one a second (D25).
- [ ] `GLOSSARY.md` retires "Narrow layout" and "Wide layout" and gains "Side panel" and "Bottom panel".
- [ ] **Hand check (the human):** 1,182 px wide, with the side panel open and collapsed.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Sizes are fixed here. Dragging, and remembering sizes and collapsed panels, is ticket 41. Collapsed state stays in memory until then, as ticket 19 has it.
- The status texts and the Stop rule don't change here; ticket 37 changes them.
