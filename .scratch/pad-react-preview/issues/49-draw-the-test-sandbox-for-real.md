# 49: Draw the test sandbox for real

**What to build:** A hidden test gets every animation frame, however many it needs, in the real pad and at every window size. Today it gets about four, then one a second. The user sees no change in the pad.

**Blocked by:** 24 (Sandbox check: placement, forms and 20 Runs)

**Build order:** next, before ticket 28.

**Status:** done

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Sandboxes; Testing Decisions (Placement); the drafts of D25. It corrects D14. User stories: 56, 84. Terms follow `GLOSSARY.md`.

**Why:** Chromium slows an iframe to one frame a second once more than three of its frames in a row were never drawn. The test sandbox is transparent and behind the app, so in the pad none of its frames is ever drawn. Numbers are under "Measured before this ticket".

**Decided by the human, Dec 28 2026:**

1. **The strip:** the sandbox stays behind the app, and the app leaves a line 1 px high uncovered along the window's top edge. The sandbox isn't put over the app, because it would then cover the editor.
2. **The scrollbar is hidden on every scrolling element in the test sandbox,** not only on its page. macOS shows or hides scrollbars by setting and by mouse or trackpad, so the same hidden test could pass on one day and fail on another. The Preview keeps its normal scrollbars. Hiding them hasn't been tried yet.
3. **Config, approved:** the test browser shows scrollbars, as a real window does (`ignoreDefaultArgs: ['--hide-scrollbars']` in `vitest.config.ts`). A test can't prove anything about a scrollbar the browser never draws. Run on Dec 27 2026: 669 of 672 tests still passed. The other three are the placement tests, which this ticket changes.

**Acceptance criteria:**

*First, before anything else is built: the strip in a real window*

- [x] In a real window on every screen that is connected, in Chromium and in Chrome, a hidden test that changes the page in each of 60 frames gets every frame, with no wait near a second. So far the strip has only run headless, at device pixel ratio 1.
- [x] The Notes give each screen's `devicePixelRatio`, as the window on it reports it. The built-in screen should report 2. An external one can report 1: the real windows of Dec 27 did.
- [x] The same again at half scale (for example `--force-device-scale-factor=0.5`), where the 1 px strip is less than one device pixel.
- [x] If no ratio 2 screen is available, run it at ratio 1 and at half scale, say in the Notes that ratio 2 is untested, and add it to the hand checks in `docs/private/bug-bash.md`. That alone doesn't keep the ticket open.
- [x] **If any of these runs fails, stop and tell the human.**
- [x] The windows take the front for a moment, so tell the human first. If the screen is locked, do the rest and leave the ticket open on this item.

*Placement*

- [x] The test sandbox stays behind the app, at 1280×800 scaled to fit, ignoring the pointer. Its opacity goes from 0 to 0.01. It needs the strip and the opacity together: either one alone still gives one frame a second (the table below).
- [x] Every screen a Run can start from leaves the strip uncovered. The page's own background is the app's surface colour, so the strip isn't a light line.
- [x] If the strip fails any check below, the fallback is the sandbox above the app at opacity 0.01, ignoring the pointer. Stop and tell the human before using it.
- [x] **The cutoff stays at 5 s.** A longer one would only hide the slowdown.

*The kept test*

- [x] A made-up hidden test moves something in each of 60 animation frames and gets all 60 inside the cutoff. At one frame a second it would be cut off.
- [x] What it moves is at the bottom right of the sandbox, far from the strip, so the test shows that any change counts and not only one near the strip.
- [x] It runs in the mounted pad, so what covers the sandbox is the app itself. In the runner's own tests nothing covers it, which is part of why ticket 24 missed this.
- [x] It is seen to fail on today's placement first. It fails again if the strip is covered, and if the opacity is 0.

*Every check from ticket 24, again, on the new placement*

- [x] At 1280×800, 1,182×800, 900×600 and 1700×1000, in the built pad and in the runner's tests: a focused element and one trusted focus event after `focus()`; a 1280×800 layout box; animation frames; an observer's entry with a `root` and with none. The results are the same at each size.
- [x] The mounted-pad click-through test passes with real input: the editor and Clear are clicked while the sandbox is on the page.
- [x] The sandbox is still not a Tab stop (kept test), and still has `aria-hidden` and `tabindex="-1"`.
- [x] 20 Runs in 20 s, with `docs/private/trace-tools/twenty-runs.mjs`, in Chromium and in Chrome. Start times go in Notes, beside ticket 24's (42 ms and 83 ms at most) and D11's 1 s line. If they cross it, stop and tell the human.
- [x] **The flake is gone:** at least 1,000 Runs of `drawnProblem` in eight pads at once at 900×600 have no slow Run. Before: 11 of 1,033. The script is `pad.mjs`, in `docs/private/trace-tools/flake-900x600/scripts/`.
- [x] **The test that failed in the suite is proven directly too,** because nothing covers the sandbox there and why it was slow is still unexplained. Run 16 copies of `runner.testSandbox.browser.test.ts` at once, in a throwaway copy of the repo, until there are at least 300 Runs at 900×600 and 300 at 1,182×800. None is cut off. Before: 3 of 96 and 1 of 96.
  - Count Runs that end in "stopped". A copy that runs second in a page can fail its focus check instead. That is a separate failure, seen on Dec 27 and not explained: count those apart and put the number in Notes.

*Scrollbar*

- [x] The test sandbox hides the scrollbar of every element that scrolls: its page, and any element inside it, whenever the element is added. The placement tests cover both, because the observer test with a `root` scrolls an element and the one with none scrolls the page.
- [x] The test browser shows scrollbars, and the placement tests keep today's expected positions. They fail if the sandbox stops hiding either kind.
- [x] The scrollbars are hidden without loosening the sandbox's policy, which still blocks inline styles until ticket 46.
- [x] Hiding them doesn't stop real scrolling: the observer tests still scroll for real.
- [x] This is the test sandbox's alone. The Preview, when ticket 36 builds it, keeps its normal scrollbars.
- [x] The pad's own page has no scrollbar at any of the four sizes, and a test says so. With one, the scale is slightly too large and the last observer entry is clipped (0.997 in view, not 1).

*Focus in a real window*

- [x] In a real Chrome window that is in front, `focus()` in the test sandbox sends one trusted focus event at once. Run `focus-front.mjs` (same folder), which drives Chrome without Playwright, because Playwright makes a page believe it has focus. It says whether Chrome was in front, and a Run that wasn't answers nothing.
- [x] The screen has to be unlocked, and the window takes the front for about 10 s, so tell the human first. If it can't be brought to the front by script, this becomes a hand check, and the Notes say so.
- [x] **If the event doesn't come, stop and tell the human.** Tickets 34 and 43 to 45 build on it.
- **Passed, Dec 28 2026, by the human's hand check:** with `focus-wait.mjs`, three real clicks on Run in a front
  Chrome window gave 3 of 3 Runs with trusted clicks, and all five hidden tests passed, the trusted focus event
  included. `focus-front.mjs` (CDP's click) had got no event; `ftf.mjs` (`Page.bringToFront` first) had got one. So a
  real click works, and `focus-front.mjs`'s miss came from how it clicked. Numbers under "Results on the human's Mac".

*Typing stays smooth*

- [x] In the built pad, with real keys typed into the editor, measure each key's time to the next paint in four cases: no sandbox on the page; a Run whose test changes the page every frame; a Debug Run doing the same; a Debug Run that has gone quiet.
- [x] Each case has at least 200 keys. An ordinary Run lasts at most 5 s, so its keys come from several. The median and the 95th percentile go in Notes.
- [x] Pass: against the case with no sandbox, the median is at most 4 ms higher and the 95th percentile at most 17 ms (one frame) higher. If either is over, stop and tell the human.

*Docs*

- [x] D25 is filled in from what was run and added to `DECISIONS.md` once the human approves it. D14 is not edited. The draft leaves the spec.
- [x] The spec is changed where it is now wrong (the list is in Notes).
- [x] `GLOSSARY.md`'s "Test sandbox" says that a sliver of it is drawn, and why.
- [x] **Hand check (the human), added to `docs/private/bug-bash.md`:** during a Debug Run whose test shows a large, bright, moving box, look for the sandbox along the top edge and everywhere else. Look over a dark part of the pad and a light part, such as a line of light text. Nothing should show, flicker or change colour.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Measured before this ticket** (Dec 27 and 28 2026; Chromium 161.0.8219.4, Chrome 159.0.8154.113; built pad unless named; nothing here is a guess unless it says so)

- **Frames a hidden test gets in 2 s** while something on the page changes each frame. A still page gets every frame in every row, which is the other reason ticket 24 missed this: its test asks for two frames of a still page.

  | Placement | Where it was run | Frames |
  |---|---|---|
  | Today: transparent, behind the app | Chromium at 900×600, 1280×800 and 1400×900; Chrome at 1280×800; real windows too | 4 or 5 |
  | Behind the app, strip uncovered, opacity 0.01 | Chromium at all four sizes, Chrome at 1280×800; headless | 121 |
  | Control: behind the app, fully covered, opacity 0.01 | Chromium at 1280×800, headless | 5 |
  | Control: behind the app, strip uncovered, opacity 0 | Chromium at 1280×800, headless | 5 |
  | Above the app, opacity 0.01 | Chromium at 900×600, headless; Chromium and Chrome at 1280×800 in real windows | 121 |

- **The strip and the opacity are both needed.** Each control changes one of them back, and each gave 5 frames in all 5 Runs. The strip with opacity 0.01, run beside them, gave 121 in all 5.
- **What moves can be far from the strip.** With the moving box at the sandbox's bottom right, the strip still gave 121 frames, at 900×600, 1280×800 and 1700×1000, headless. The first Run after the page loads had one pause of about 0.1 s, so 113 to 115 frames; not explained.
- **The reason, from Chromium's own trace:** `ThrottleUndrawnFrames` 121 times in one Run with today's placement, and never with the sandbox drawn.
- **The strip and ticket 24's five hidden tests:** all passed in 60 of 60 Runs, 15 at each size, headless.
- **The flaky test** (`runner.testSandbox.browser.test.ts`, the 900×600 case) is the same slowdown. It needs six frames, and at one a second the sixth comes at about 5.2 s, after the cutoff. It isn't only that size: 16 copies at once, six times over, were cut off in 3 of 96 at 900×600, 1 of 96 at 1,182×800 and 0 of 96 at 1280×800. With a 20 s cutoff, 0 of 960 were cut off.
- **Not explained:** why, in the runner's tests, only a scaled sandbox is ever slow. Nothing covers it there. At opacity 0.01 it was slow in 0 of 745 Runs at 900×600, against 13 of 446 at opacity 0 in the same batch.
- **Scrollbar:** a page taller than the sandbox gets a 15 px scrollbar in a real window on this machine. The test browser hides it.
  - **The scale:** unchanged. `100vw` and the 1280×800 box are the same.
  - **Observer positions:** what is laid out from the right edge moves 15 px left (1065, not 1080), and a full-width element is 15 px narrower (285, not 300). Entries still arrive, fully in view.
- **Focus:** not run in a real frontmost window, because the screen was locked. In headless Chrome driven without Playwright, `focus()` sent no focus event at all while the page was inactive, and one trusted event at once after the page was brought to the front. So a frontmost window probably works (a guess).
- The scripts and data are in `docs/private/trace-tools/flake-900x600/` (git-ignored).

**Notes:**

- **Later tickets this changes:**

  | Ticket | What changes |
  |---|---|
  | 34, React in the test sandbox | Is blocked by this one too. React tests that animate or wait on frames would be cut off without it. The React runtime hides scrollbars in the test sandbox too. |
  | 42, `frames(n)` and real scrolling | Its note says ticket 24 proved the observer fires. That now rests on this ticket. `frames(n)` needs it for any `n` past about three on a page that changes. |
  | 36, the Preview | One runtime serves both sandboxes, so hiding scrollbars must be the test sandbox's alone. |
  | 25, new layout | The new layout leaves the strip uncovered, and the kept test still passes. |
  | 41, drag to resize | The same as 25. |
  | 43, focus handed back | Rests on the focus result here. Its Debug Run step, `display: none` after "tests done", still works. |
  | 44, typing and clicks | The shield covers the editor only, so it must stay off the strip. Its paste, drag and wheel hand check is unchanged. |
  | 45, focus-left and tab-hidden notices | Rests on the focus result here. The wordings stand. |

  This ticket adds 49 to ticket 34's "Blocked by", corrects ticket 42's note, adds the strip to 25 and 41, and adds the scrollbar rule to 34 and 36. The rest need no edit.
- **Spec text to change,** all in "Sandboxes" and "Testing Decisions (Placement)":
  - "Placement": the second and third tries say "invisible" and "transparent". Add the fourth, which is used: behind the app, almost transparent, with a strip uncovered.
  - "What a placement must pass": add many frames in a row on a page that changes, with the app covering the sandbox, and in a browser that shows scrollbars.
  - "Result (ticket 24)": it says the third placement passed. Add what this ticket found.
  - "Placement", kept runner tests: add the 60-frame test and the hidden scrollbars.
  - "Hand checks": add whether the sandbox can be seen.
- **Anything opaque over the strip brings the slowdown back:** a dialog's backdrop is see-through, but a full-screen panel would not be. The kept test covers the pad as it is, not every later screen.
- A hidden tab, or a window fully covered by another, still stops frames. That is ticket 45's.

**Results so far: cloud VM, virtual display, 4 cores** (Dec 28 2026; Playwright's Chromium 161.0.8219.4 and Chrome for Testing 159.0.8154.112). Every number in this section is from that machine. The rest of the ticket moves to the human's Mac. `docs/private/` isn't in a cloud clone, so stand-in scripts were used, not the ones named above.

- **How the strip is made:** the pad stays as high as the window and has a see-through top border 1 px high that its background doesn't paint under. A 1 px margin was tried first: in Vitest's test page it made the page 801 px high and brought a scrollbar.
- **Headed windows on a virtual display, not physical screens.** Built pad, a box moved at the sandbox's bottom right in each of 60 frames, 5 Runs per row and browser. The criterion about real screens stays open.

  | `devicePixelRatio` (set by `--force-device-scale-factor`) | Chromium: 60 frames, longest wait | Chrome: 60 frames, longest wait |
  |---|---|---|
  | 1 | 987 to 996 ms, 24 ms | 985 to 996 ms, 26 ms |
  | 2 | 984 to 995 ms, 27 ms | 981 to 1,006 ms, 36 ms |
  | 0.5 | 983 to 1,014 ms, 52 ms | 986 to 994 ms, 24 ms |

  The old placement at ratio 1 was cut off in 2 of 2 Runs in each browser.
- **Frames in 2 s, headless, built pad,** 3 Runs at each of the four sizes: 120 to 122 in Chromium, 119 to 122 in Chrome.
- **Ticket 24's five hidden tests, headless, built pad,** 5 Runs at each of the four sizes: Chrome 20 of 20 Runs passed, Chromium 19 of 20. The other Run failed "animation frames fire"; its message wasn't recorded (see "Repeated timestamps").
- **A rare stall remains, so "no slow Run" is not met here.** Runs of `drawnProblem` in eight pads at once at 900×600, Chromium, headless. This is the time inside the tests, without the sandbox's start, which is slow at times under this load:

  | Placement | Runs | Over 0.5 s in the tests | Cut off |
  |---|---|---|---|
  | The strip, opacity 0.01 | 5,627 (365, 1,723, 1,785, 1,754) | 4: waits of 691, 773 and 1,370 ms, and one Run of 1,527 ms in all | 0 |
  | Control: on top, opacity 1 | 4,373 (553, 1,898, 1,922) | 1: a wait of 445 ms, 514 ms in all | 0 |

  Timers in the sandbox kept running during the three waits that were timed. Not explained. Counted with the sandbox's start, on an earlier batch, 6 of 380 Runs took over 1 s with the strip and 123 of 155 with the old placement.
- **Repeated timestamps: an existing test can now fail.** "animation frames fire" needs the second frame's timestamp to be later than the first's, and Chromium sometimes gives both the same one. In the eight-pad Runs: 20 of 2,468 with the strip (5 of 380, 7 of 365, 8 of 1,723), 1 of 553 with the control. So the strip isn't the only cause. The last two batches' counts weren't kept. The test is unchanged; the human decides.
- **The kept 60-frame test** fails on the old placement, with the strip covered, and at opacity 0. It passes with both.
- **Scrollbars:** hidden by a style sheet made in script, with the policy unchanged. The placement tests fail if only the page's is hidden (285 px wide, not 300) and if only the elements' are (1065, not 1080). The sheet doesn't reach into a shadow root.
- **Suite time:** before, 51.95, 40.31 and 39.71 s (median 40.31 s, 672 tests); the first of those runs failed on the 900×600 flake. After: two runs only, 47.20 and 51.95 s (679 tests). The first failed on `runner.browser.test.ts`, which still expected opacity 0; it now expects 0.01, and the second passed. That is more than the 5 s limit above the median before, but not a median of three: measure it properly.
- **Not run here:** 20 Runs in 20 s, the 16 copies of the runner's test, focus in a front window, typing, the suite's time after as a median of three, code review.
- **Still to write:** D25, from the Mac's numbers. Code comments already name it, and it isn't in `DECISIONS.md` yet. The hand check has to be added to `docs/private/bug-bash.md`; its text is in the spec's "Hand checks".

**Results on the human's Mac** (Dec 28 2026; MacBook with M3 Pro, 11 cores; Chromium 161.0.8219.4, Chrome 159.0.8154.113). The
pads were built from this branch in a throwaway copy, with JSU-1's hidden test swapped for a probe. The raw data and
probe scripts are in `docs/private/trace-tools/flake-900x600/evidence/mac-dec28/` (git-ignored).

- **The strip in real windows: passes.** Headed windows, the built pad, a box at the sandbox's bottom right moved in
  each of 60 frames, 5 Runs per row and browser. Every Run got 60 of 60 frames and passed.

  | Screen, as the window reports it | Scale | Chromium: ms, longest wait | Chrome: ms, longest wait |
  |---|---|---|---|
  | Built-in Retina, `devicePixelRatio` 2, 120 Hz | native | 491 to 539, 50 (first Run), else 9 | 493 to 665, 175 (first Run), else 9 |
  | Built-in Retina | 0.5 | 493 to 499, 9 | 492 to 496, 9 |
  | Odyssey G5, ratio 1, 60 Hz | native | 997 to 1,000, 18 | 988 to 1,146, 167 (first Run), else 18 |
  | Odyssey G5 | 0.5 | 991 to 1,000, 18 | 989 to 999, 18 |
  | LC32G5xT, ratio 1, 144 Hz | native | 409 to 416, 8 | 411 to 417, 8 |
  | LC32G5xT | 0.5 | 410 to 415, 8 | 412 to 416, 8 |

  The built-in screen is too short for a 1280×800 page: the window was 1280×778 to 782. Control, opacity 0 in a real
  window at ratio 1: cut off in 2 of 2 Runs in each browser.
- **Repeated timestamps: none on this machine.** 0 in 60 real-window Runs (about 3,500 frame gaps), and "animation
  frames fire" passed in all 4,797 eight-pad Runs below. At the cloud's rate (20 of 2,468) about 39 were due. The test
  is unchanged.
- **The flake is gone:** `drawnProblem` in eight pads at once at 900×600, Chromium, headless. With the strip: 1,598 and
  3,199 Runs, 0 slow, 0 cut off, all five tests passed in every Run, the longest gap between two events 59 ms and the
  longest time inside the tests 158 ms. Control on the old placement, same machine: 21 of 1,408 slow (1.5%), the
  longest 4,262 ms, 0 cut off.
- **16 copies of `runner.testSandbox.browser.test.ts` at once,** 20 rounds: 320 Runs at each of the four sizes. None
  ended in "stopped". Counted apart: the focus check failed in 480 of 1,280 Runs, 6 files a round in every round, at
  every size. Vitest runs 10 files at a time here, so those are the 6 that run second in a page. Every other check in
  them passed. Not explained.
- **20 Runs in 20 s** (`twenty-runs.mjs`, a one-line Preview stand-in): test sandbox start, Chromium median 24 ms and at
  most 30 ms, Chrome median 25 ms and at most 31 ms (ticket 24: 42 and 83 ms; D11's line: 1 s). Preview stand-in at
  most 14 and 11 ms. Renderers 4 before, peak 14, 4 after. All 8 of JSU-1's tests passed in all 20, in both.
- **Focus in a front window: open.** `focus-front.mjs`, in a real Chrome window that was in front: no focus event in 3
  of 3 Runs, though `focus()` did focus the element. The same headless, and the same on the old placement, so this
  branch isn't the cause. The Dec 27 scripts, headless: `fte.mjs` (focus emulation) got no event, and `ftf.mjs`
  (`Page.bringToFront` before each Run) got one trusted event at once, in 3 of 3. `ftf.mjs` in a real front window: 3
  of 3. A guess: `focus-front.mjs` never gives the tab keyboard focus, which a real click does. A hand check with a
  real click on Run would settle it.
- **Typing: over the limit, so stopped here.** The built pad at 1280×800, headless, real keys from the browser driver
  into the editor, 220 keys a case. Time from the key's event to the first frame after it, in ms:

  | Case | Chromium median, p95 | Chrome median, p95 |
  |---|---|---|
  | No sandbox | 8.4, 19.3 | 7.0, 19.8 |
  | Run, page changing every frame | 12.5 (+4.1), 19.7 (+0.4) | 11.9 (+4.9), 21.6 (+1.8) |
  | Debug Run, the same | 10.9 (+2.5), 18.9 (−0.4) | 11.7 (+4.7), 19.8 (+0.0) |
  | Debug Run, quiet | 6.1 (−2.3), 18.6 (−0.7) | 5.9 (−1.1), 21.3 (+1.5) |

  The median limit is +4 ms: three cases are over it, by 0.1 to 0.9 ms. Every 95th percentile is within its 17 ms. The
  measure counts to the next animation frame, so it moves in steps of a frame. A 30-key trial had 11.1 ms with no
  sandbox, so run-to-run noise is likely a few ms (a guess). Not run: headed windows, or the old placement as a control.
- **Typing, measured again in real windows: passes, with a note** (decided with the human before the run). The 60 Hz
  Odyssey G5, 1280×800, 4 rounds. Each round opens with a no-sandbox chunk, then the new and the old placement in
  turn, the order swapped each round; a fifth no-sandbox chunk ends it. The old placement is the new build with the
  strip covered and opacity 0, toggled per Run in the same page. 60 keys per chunk, 240 per case. The rule: new minus
  old inside the spread of the five no-sandbox chunk medians passes with a note; outside it in the pooled median and in
  3 of 4 rounds, the cost goes to the human and the limit stays. Median key to the next frame, in ms:

  | | Chromium | Chrome |
  |---|---|---|
  | No sandbox: chunk medians (spread) | 8.6 9.2 11.1 10.9 9.4 (2.5) | 9.5 13.1 12.8 10.8 12.5 (3.6) |
  | Run, page changing: new, old, new − old | 10.9, 8.9, +2.0 (rounds +3.1 +2.1 +1.1 +1.9) | 12.8, 11.7, +1.1 (rounds −1.5 +1.7 +2.5 +0.9) |
  | Debug Run, page changing | 11.0, 10.3, +0.8 | 11.0, 12.5, −1.5 |
  | Debug Run, quiet | 6.1, 5.7, +0.4 | 6.4, 6.5, −0.1 |

  Every 95th percentile is within 0.3 ms of the no-sandbox one, and the medians are within 1.4 ms of it, so the
  original limits are met too. The note: Chromium's Run case is higher in all four rounds, so a cost of about 2 ms is
  probably real, though inside the baseline's spread. The sandbox got 240 frames in 4 s with the strip and 67 to 69
  under the old placement: while keys are typed, more of its frames get through than the one a second it gets alone.
  The same run on the 144 Hz screen (by mistake, first): new minus old between −1.1 and −0.3 ms in every case.
  The first, headless measurement above was over the limit; the real-window one replaces it.
- **Focus with a real click: passes.** macOS blocks mouse events posted by a script here (the pointer didn't move:
  no Accessibility access), and computer use can only read a browser, so the human clicked. `focus-wait.mjs` (in
  `flake-900x600/scripts/`) waits for three real clicks on Run. Two tries had no clicks within their 5 minutes. The
  third, run by the human, reported 3 of 3 Runs with trusted clicks, Chrome in front, and all five hidden tests
  passed, the focus check included. Reported by the human; its output isn't in the evidence folder.
- **The 480 focus failures in the 16 copies can't happen in the ordinary suite.** The file fails only after a copy
  of itself in the same page: two copies with one worker fail all four focus checks in the second. Its own suite has
  one copy. The whole browser project with one worker, so every file shares one page, passes 21 of 21 files, and in
  two shuffled orders (seeds 11 and 29) it passed 11th and 15th.
- **Found on the way, older than this ticket:** in both shuffled one-worker orders, two tests in
  `Pad.browser.test.tsx` time out at 15 s: "lets clicks through to the pad while its test sandbox is drawn over the
  window" and "is discarded by the Run shortcut". `main` fails the same way at seed 11. The default order passes.
- **The kept 60-frame test, on the Mac:** fails at opacity 0 and with the strip covered, and passes with both.
- **Ticket 24's five checks in the built pad,** headless, one pad for 15 s at each size: 645 Runs over the four sizes
  and both browsers, all five passed in every one, the longest 242 ms. Focus here is Playwright's.
- **Suite time,** alternating `main` and this branch, nothing else running: before 23.13, 23.13 and 23.54 s (median
  23.13 s, 672 tests); after 23.55, 23.81 and 23.66 s (median 23.66 s, 679 tests). This ticket adds 0.53 s.
- **Code review** (standards and spec, Dec 28), and what the human decided:
  - The four window sizes are one list, `PLACEMENT_WINDOW_SIZES` in `src/runner/testHelpers.ts`, used by both tests.
  - The opacity and the strip's height are named once, `TEST_SANDBOX_OPACITY` and `UNCOVERED_STRIP_PX` in
    `runner.ts`; the pad sets its top border from the second, not from Tailwind's default width. With it set to 0 the
    kept 60-frame test fails.
  - `hideScrollbars`'s comment says it runs for every sandbox today and that ticket 36 must keep it out of the Preview.
  - Recorded, not built: scrollbars inside a shadow root or an iframe in the sandbox aren't hidden. It is in D25 (and its
    "Revisit when"), the spec's "Sandboxes" and "Known gaps", and the glossary.
  - Ticket 42's rule that `frames(n)` counts callbacks stays, with its reason corrected: repeated timestamps were seen on
    a Linux cloud machine under load, never on the Mac, and CI runs on Linux.
  - D25 approved by the human with that gap added, and is in `DECISIONS.md`; its draft left the spec. D14 is not edited.
- **Found on the way:** pad tests that time out by file order are drafted as ticket 50, not fixed here.
- **The suite's time after** was measured before the review fixes, which add no test.
- **"animation frames fire" now lets the second timestamp equal the first,** but never come before it (decided by the
  human, Dec 29 2026, built with ticket 50). Chromium on Linux repeats frame timestamps under load: on the cloud machine
  on Dec 28 (above), in CI on Dec 28 (run 52406682476, first attempt), and in 3 of 15 one-worker runs of the browser
  tests in ticket 50's cloud session. The Mac never has. The test still proves that two frames in a row fire.
