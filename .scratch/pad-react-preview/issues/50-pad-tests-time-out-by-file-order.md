# 50: Pad tests that time out by file order

**What to build:** three pad tests pass whatever order Vitest runs the browser test files in. Today, in some orders,
each waits 15 s on real input and times out. The user sees no change in the pad.

**Blocked by:** none.

**Status:** ready-for-agent

**Runs:** cloud (no screen or private files needed, and Linux is where it failed)

**The tests:**

- `Pad.browser.test.tsx` › "a Run" › "lets clicks through to the pad while its test sandbox is drawn over the window"
- `Pad.browser.test.tsx` › "a Debug Run" › "is discarded by" the Run shortcut (one case of an `it.each`)
- `Pad.draft.browser.test.tsx` › "is undone by Cmd+Z, which brings the code back and saves it as the draft again"

**Why:** CI runs the suite on Linux, with fewer workers than there are browser test files, so most files share a page
with others and the order varies by machine and cache. A test that depends on the files before it fails at random
there, and the suite can't be trusted to say whether a change broke something.

**Seen so far** (nothing here is a guess unless it says so):

- On the human's Mac, Dec 28 2026, Chromium 161.0.8219.4: the whole browser project with one worker
  (`--project chromium --maxWorkers=1`), so all 21 files share one page.
  - Default order: 21 of 21 files passed.
  - `--sequence.shuffle.files --sequence.seed=11` and `--sequence.seed=29`, on ticket 49's branch: the first two tests
    timed out at about 15 s in both, and every other test passed. The log also shows "ResizeObserver loop completed
    with undelivered notifications".
  - Seed 11 on `main` (`8484ed7`): the same two tests timed out the same way. So this is older than ticket 49.
- On `main`'s CI, Dec 28 2026 at 16:49 UTC, "is undone by Cmd+Z" timed out the same way (reported by the human).
  It hasn't been run on the Mac in a failing order yet.
- Logs: `docs/private/trace-tools/flake-900x600/evidence/mac-dec28/` (`one-worker-11.txt`, `one-worker-29.txt`,
  `main-seed11.txt`; git-ignored, so not in a cloud clone and not needed for this ticket).

**Not known:** which earlier file leaves the state behind, and what that state is. A guess: real input lands on
something an earlier file left on the page, or focus is somewhere the test doesn't expect. Unchecked.

**Acceptance criteria:**

- [ ] Find the file, or the pair of files, that makes each of the three tests fail, from the shuffled orders. The Notes
      say what state it leaves behind and how that was shown.
- [ ] Fix the cause: the earlier file cleans up, or the test sets the state it needs. Never raise a timeout, retry,
      skip or weaken a test to get green.
- [x] A kept guard, if one can be found cheaply: a test that fails when the state is left behind. If none can, the
      Notes say why.
- [ ] The browser project with one worker passes in the default order and in at least 10 shuffled orders, seeds 11
      and 29 included. Note the seeds.
- [x] "is undone by Cmd+Z" is seen failing in some order before the fix, on Linux (a cloud session) or on the Mac, or
      the Notes say it couldn't be.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after, as the median of three
      quiet runs (D22).

**Notes:**

**State: stopped, waiting for the human.** The fix is committed on this branch, with no pull request yet. Two decisions are open, under "Open".

*"is undone by Cmd+Z": found and fixed* (Dec 29 2026, cloud session, Linux, 4 cores, Playwright's Chromium)

- **What is left behind:** a tab that no longer finds itself idle. Resizing the window while a pad is drawing can stop
  Chromium from ever again telling the page "no frame is coming soon". `requestIdleCallback` then runs only in the time
  left just after a drawn frame, and on a still page it may never run. It is the tab's state, so it outlives the file.
- **Why the test hung:** it clicked the word `mine`. A word has an element of its own only once Monaco has coloured the
  line, and Monaco does that in an idle callback with no time limit. The click waited for an element that never came.
- **Which file:** `Pad.layout.browser.test.tsx`, and less often `Pad.collapse.browser.test.tsx`: both resize the window
  with pads on the page. It is a race, so the same order passes or fails from run to run.
- **How it was shown:**
  - Before the fix, seed 4 failed on this test and seed 12 on "is saved with every key typed into the editor", which
    clicks a word too. Both had `Pad.layout` earlier in the tab. In the failed CI run, by its start and end times, the
    file ran straight after `Pad.layout`.
  - A loop that opens a pad and waits for the coloured line, 40 times a run: 0 stalls in 80 alone, 6 in 80 after
    `Pad.layout`, 1 in 40 after `Pad.collapse`. After `runner.hiddenTests`, a click alone or resizes with no pad: none.
  - During a hang every animation frame asked for had fired, idle callbacks had not, not even a new one from the outer
    page. One animation frame ended it within 10 ms.
  - Chromium's trace of a stalling run: the message came 3 times, the last at the moment of a resize from 1280 to
    1182 px, and never again. Two runs that didn't stall had it 65 and 62 times.
  - A tab broken on purpose with 3 to 5 resizes stayed broken, and another resize didn't mend it. The test timed out
    there when repeated, and passed 41 of 41 in a tab left alone.
- **The fix:** the tests click the editor's whole first line (`clickFirstLine`), which is there coloured or not. The
  earlier file can't clean up, because another resize, the one thing tried, does not mend the tab. With idle callbacks blocked for the whole of a file,
  six tests failed before, all on such a click, and none after.
- **The guard:** "goes where the tests click, on a page the browser never finds idle", in `Pad.browser.test.tsx`. It
  blocks idle callbacks itself, so it fails every time and not by chance. It guards the helper. A new test that clicks a
  word directly is not caught.
- **In the app** (a guess, not tried): after a resize, code could stay uncoloured until something next draws a frame.

*The other two tests: not reproduced, so not explained*

- "lets clicks through" and "is discarded by the Run shortcut" passed in all 36 one-worker runs made here, before and
  after the fix, six of them at seeds 11 and 29. They also passed 25 of 25 repeats each in a tab broken as above, and with
  idle callbacks blocked. So the cause above does not explain them. They have failed only on the Mac.

*Orders run after the fix, one worker:* default and seeds 1 to 9, 11, 12 and 29. Every pad test passed in all 13. Seeds 2
and 11 failed on a test this ticket doesn't touch (below). Run again once: 11 passed, 2 failed on the same test.

*Open*

1. **`runner.testSandbox.browser.test.ts` › "has real focus, layout, frames and observers"** fails now and then on
   "the second frame was not later than the first": the repeated timestamps of ticket 49. It failed in 3 of 15 runs after
   the fix and 0 of 21 before, with two or three runs at once. This change isn't the cause: in seed 2 that file runs first
   in the tab, and it imports nothing changed here. Changing what it asserts is the human's decision.
2. **The two Mac-only tests** need a run on the Mac.

*Suite time* (this cloud machine, nothing else running, old and new code in turn): before, 46.14, 47.20 and 44.35 s
(median 46.14 s, 691 tests); after, 47.74, 45.91 and 44.62 s (median 45.91 s, 692 tests). No cost. Three runs of the old
code hours earlier had a median of 39.46 s, so the machine itself had slowed.
