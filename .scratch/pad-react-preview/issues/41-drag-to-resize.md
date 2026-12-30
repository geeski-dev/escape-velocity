# 41: Drag to resize the panels

**What to build:** The user drags the dividers to give any panel more room, and the pad opens the way they left it.

**Blocked by:** 36 (The Preview shows the app)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Pad (Layout); D21. User stories: 11 to 15. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Dividers between the side panel, editor, Preview and bottom panel can be dragged, using `react-resizable-panels`.
- [ ] Minimum sizes mean no panel can be dragged shut.
- [ ] Sizes and collapsed panels are remembered across reloads. Storage that fails is handled as drafts are: nothing throws.
- [ ] Double-clicking a divider resets its sizes.
- [ ] Monaco re-measures when its box changes, and typed code survives every resize.
- [ ] Mounted-pad tests use a real drag and a real double-click, and cover minimum sizes, a remount, and Monaco's measured width.
- [ ] Ticket 25's collapse buttons, starting sizes and layout tests still hold.
- [ ] The pad still leaves the window's top 1 px uncovered, and ticket 49's 60-frame test still passes. Nothing opaque covers that line, or the hidden tests' animation frames drop to one a second (D25).
- [ ] A `ts` problem, with no Preview, resizes and remembers its sizes too.
- [x] D21 is committed (approved by the human, 2026-12-30).
- [ ] **Hand check (the human):** 1,182 px wide, with the side panel open and collapsed.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- The package was installed before ticket 24.
