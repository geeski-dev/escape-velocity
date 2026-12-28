# 49: Draw the test sandbox for real

**What to build:** A hidden test gets every animation frame, however many it needs, in the real pad and at every window size. Today it gets about four, then one a second. The user sees no change in the pad.

**Blocked by:** 24 (Sandbox check: placement, forms and 20 Runs)

**Build order:** next, before ticket 28.

**Status:** needs-info (the human approves this ticket, D25's draft and the three questions below)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Sandboxes; Testing Decisions (Placement); the drafts of D25. It corrects D14. User stories: 56, 84. Terms follow `GLOSSARY.md`.

**Why:** Chromium slows an iframe to one frame a second once more than three of its frames in a row were never drawn. The test sandbox is transparent and behind the app, so in the pad none of its frames is ever drawn. Numbers are under "Measured before this ticket".

**Questions for the human, before the build:**

1. **The strip:** the sandbox stays behind the app, and the app leaves a line 1 px high uncovered along the window's top edge. Proposed. The other way that works puts the sandbox over the whole app, the editor included.
2. **The scrollbar:** hide it inside the test sandbox. Proposed, because macOS shows or hides scrollbars by setting and by mouse or trackpad, so the same hidden test could pass on one day and fail on another. Hiding it hasn't been tried yet. The other way is to leave it and have hidden tests allow for 15 px.
3. **Ask first (config):** the test browser shows scrollbars, as a real window does (`ignoreDefaultArgs: ['--hide-scrollbars']` in `vitest.config.ts`). Proposed, because a test can't prove anything about a scrollbar the browser never draws. Run on Dec 27 2026: 669 of 672 tests still passed. The other three are the placement tests, which this ticket changes.

**Acceptance criteria:**

*Placement*

- [ ] The test sandbox stays behind the app, at 1280×800 scaled to fit, ignoring the pointer. Its opacity goes from 0 to 0.01. At exactly 0 it is never drawn, strip or no strip.
- [ ] Every screen a Run can start from leaves the strip uncovered. The page's own background is the app's surface colour, so the strip isn't a light line.
- [ ] If the strip fails any check below, the fallback is the sandbox above the app at opacity 0.01, ignoring the pointer. Stop and tell the human before using it.
- [ ] **The cutoff stays at 5 s.** A longer one would only hide the slowdown.

*The kept test*

- [ ] A made-up hidden test changes something on the page in each of 60 animation frames and gets all 60 inside the cutoff. At one frame a second it would be cut off.
- [ ] It runs in the mounted pad, so what covers the sandbox is the app itself. In the runner's own tests nothing covers it, which is part of why ticket 24 missed this.
- [ ] It is seen to fail on today's placement first. It fails again if the strip is covered, and if the opacity is 0.

*Every check from ticket 24, again, on the new placement*

- [ ] At 1280×800, 1,182×800, 900×600 and 1700×1000, in the built pad and in the runner's tests: a focused element and one trusted focus event after `focus()`; a 1280×800 layout box; animation frames; an observer's entry with a `root` and with none. The results are the same at each size.
- [ ] The mounted-pad click-through test passes with real input: the editor and Clear are clicked while the sandbox is on the page.
- [ ] The sandbox is still not a Tab stop (kept test), and still has `aria-hidden` and `tabindex="-1"`.
- [ ] 20 Runs in 20 s, with `docs/private/trace-tools/twenty-runs.mjs`, in Chromium and in Chrome. Start times go in Notes, beside ticket 24's (42 ms and 83 ms at most) and D11's 1 s line. If they cross it, stop and tell the human.
- [ ] **The flake is gone:** at least 1,000 Runs of `drawnProblem` in eight pads at once at 900×600 have no slow Run. Before: 11 of 1,033. The script is `pad.mjs`, in `docs/private/trace-tools/flake-900x600/scripts/`.

*Scrollbar*

- [ ] As the human decides in questions 2 and 3. If both are yes, the placement tests run in a browser that shows scrollbars and keep today's expected positions, because the sandbox hides its own. A test fails if the sandbox stops hiding it.
- [ ] Hiding it doesn't stop real scrolling: the observer tests still scroll for real.
- [ ] The pad's own page has no scrollbar at any of the four sizes, and a test says so. With one, the scale is slightly too large and the last observer entry is clipped (0.997 in view, not 1).

*Focus in a real window*

- [ ] In a real Chrome window that is in front, `focus()` in the test sandbox sends one trusted focus event at once. Run `focus-front.mjs` (same folder), which drives Chrome without Playwright, because Playwright makes a page believe it has focus. It says whether Chrome was in front, and a Run that wasn't answers nothing.
- [ ] The screen has to be unlocked, and the window takes the front for about 10 s, so tell the human first. If it can't be brought to the front by script, this becomes a hand check, and the Notes say so.
- [ ] **If the event doesn't come, stop and tell the human.** Tickets 34 and 43 to 45 build on it.

*Typing stays smooth*

- [ ] In the built pad, with real keys typed into the editor, measure each key's time to the next paint in four cases: no sandbox on the page; a Run whose test changes the page every frame; a Debug Run doing the same; a Debug Run that has gone quiet.
- [ ] Each case has at least 200 keys. An ordinary Run lasts at most 5 s, so its keys come from several. The median and the 95th percentile go in Notes.
- [ ] Pass: neither is more than one frame (17 ms) above the case with no sandbox. If one is, stop and tell the human.

*Docs*

- [ ] D25, whose draft assumes yes to questions 1 and 2, is filled in from what was run and added to `DECISIONS.md` once the human approves it. D14 is not edited. The draft leaves the spec.
- [ ] The spec is changed where it is now wrong (the list is in Notes).
- [ ] `GLOSSARY.md`'s "Test sandbox" says that a sliver of it is drawn, and why.
- [ ] **Hand check (the human), added to `docs/private/bug-bash.md`:** during a Debug Run whose test shows a large, bright, moving box, look for the sandbox along the top edge and everywhere else. Look over a dark part of the pad and a light part, such as a line of light text. Nothing should show, flicker or change colour.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Measured before this ticket** (Dec 27 2026; Chromium 161.0.8219.4, Chrome 159.0.8154.113; built pad unless named; nothing here is a guess unless it says so)

- **Frames a hidden test gets in 2 s** while something on the page changes each frame. A still page gets every frame in every row, which is the other reason ticket 24 missed this: its test asks for two frames of a still page.

  | Placement | Where it was run | Frames |
  |---|---|---|
  | Today: transparent, behind the app | Chromium at 900×600, 1280×800 and 1400×900; Chrome at 1280×800; real windows too | 4 or 5 |
  | Behind the app, strip uncovered, opacity 0.01 | Chromium at all four sizes, Chrome at 1280×800; headless | 121 |
  | Behind the app, a 2×2 px corner uncovered, opacity 0 | Chromium at 1280×800, headless | 5 |
  | Above the app, opacity 0.01 | Chromium at 900×600, headless; Chromium and Chrome at 1280×800 in real windows | 121 |

- **The reason, from Chromium's own trace:** `ThrottleUndrawnFrames` 121 times in one Run with today's placement, and never with the sandbox drawn.
- **The strip and ticket 24's five hidden tests:** all passed in 60 of 60 Runs, 15 at each size, headless.
- **The flaky test** (`runner.testSandbox.browser.test.ts`, the 900×600 case) is the same slowdown. It needs six frames, and at one a second the sixth comes at about 5.2 s, after the cutoff. It isn't only that size: 16 copies at once, six times over, were cut off in 3 of 96 at 900×600, 1 of 96 at 1,182×800 and 0 of 96 at 1280×800. With a 20 s cutoff, 0 of 960 were cut off.
- **Not explained:** why, in the runner's tests, only a scaled sandbox is ever slow.
- **Scrollbar:** a page taller than the sandbox gets a 15 px scrollbar in a real window on this machine. The test browser hides it.
  - **The scale:** unchanged. `100vw` and the 1280×800 box are the same.
  - **Observer positions:** what is laid out from the right edge moves 15 px left (1065, not 1080), and a full-width element is 15 px narrower (285, not 300). Entries still arrive, fully in view.
- **Focus:** not run in a real frontmost window, because the screen was locked. In headless Chrome driven without Playwright, `focus()` sent no focus event at all while the page was inactive, and one trusted event at once after the page was brought to the front. So a frontmost window probably works (a guess).
- The scripts and data are in `docs/private/trace-tools/flake-900x600/` (git-ignored).

**Notes:**

- **Later tickets this changes:**

  | Ticket | What changes |
  |---|---|
  | 34, React in the test sandbox | Is blocked by this one too. React tests that animate or wait on frames would be cut off without it. |
  | 42, `frames(n)` and real scrolling | Its note says ticket 24 proved the observer fires. That now rests on this ticket. `frames(n)` needs it for any `n` past about three on a page that changes. |
  | 25, new layout | The new layout leaves the strip uncovered, and the kept test still passes. |
  | 41, drag to resize | The same as 25. |
  | 43, focus handed back | Rests on the focus result here. Its Debug Run step, `display: none` after "tests done", still works. |
  | 44, typing and clicks | The shield covers the editor only, so it must stay off the strip. Its paste, drag and wheel hand check is unchanged. |
  | 45, focus-left and tab-hidden notices | Rests on the focus result here. The wordings stand. |

  This ticket adds 49 to ticket 34's "Blocked by", corrects ticket 42's note, and adds the strip to 25 and 41. The rest need no edit.
- **Spec text to change,** all in "Sandboxes" and "Testing Decisions (Placement)":
  - "Placement": the second and third tries say "invisible" and "transparent". Add the fourth, which is used: behind the app, almost transparent, with a strip uncovered.
  - "What a placement must pass": add many frames in a row on a page that changes, with the app covering the sandbox, and in a browser that shows scrollbars.
  - "Result (ticket 24)": it says the third placement passed. Add what this ticket found.
  - "Placement", kept runner tests: add the 60-frame test and the scrollbar.
  - "Hand checks": add whether the sandbox can be seen.
- **Anything opaque over the strip brings the slowdown back:** a dialog's backdrop is see-through, but a full-screen panel would not be. The kept test covers the pad as it is, not every later screen.
- A hidden tab, or a window fully covered by another, still stops frames. That is ticket 45's.
