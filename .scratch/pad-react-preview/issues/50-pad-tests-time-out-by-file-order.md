# 50: Pad tests that time out by file order

**What to build:** three pad tests pass whatever order Vitest runs the browser test files in. Today, in some orders,
each waits 15 s on real input and times out. The user sees no change in the pad.

**Blocked by:** none.

**Status:** done

**Runs:** cloud (no screen or private files needed, and Linux is where it failed)

**The tests** (the first two moved to ticket 51, decided by the human on Dec 29 2026):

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
- Logs: `scripts/measure/trace-tools/flake-900x600/evidence/mac-dec28/` (`one-worker-11.txt`, `one-worker-29.txt`,
  `main-seed11.txt`; not needed for this ticket).

**Not known:** which earlier file leaves the state behind, and what that state is. A guess: real input lands on
something an earlier file left on the page, or focus is somewhere the test doesn't expect. Unchecked.

**Acceptance criteria:**

- [x] Find the file, or the pair of files, that makes each of the three tests fail, from the shuffled orders. The Notes
      say what state it leaves behind and how that was shown. **Met for "is undone by Cmd+Z"; the other two are ticket 51.**
- [x] Fix the cause: the earlier file cleans up, or the test sets the state it needs. Never raise a timeout, retry,
      skip or weaken a test to get green.
- [x] A kept guard, if one can be found cheaply: a test that fails when the state is left behind. If none can, the
      Notes say why.
- [x] The browser project with one worker passes in the default order and in at least 10 shuffled orders, seeds 11
      and 29 included. Note the seeds.
- [x] "is undone by Cmd+Z" is seen failing in some order before the fix, on Linux (a cloud session) or on the Mac, or
      the Notes say it couldn't be.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after, as the median of three
      quiet runs (D22).

**Notes:**

**Closed on the Cmd+Z fix** (decided by the human, Dec 29 2026). The two `Pad.browser` tests are ticket 51.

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
  earlier file can't clean up: another resize, the one thing tried, doesn't mend the tab. With idle callbacks blocked
  for the whole of a file, six tests failed before, all on such a click, and none after.
- **The guard:** "goes where the tests click, on a page the browser never finds idle", in `Pad.browser.test.tsx`. It
  blocks idle callbacks itself, so it fails every time and not by chance. It guards the helper. A new test that clicks a
  word directly is not caught.
- **In the app** (a guess, not tried): after a resize, code could stay uncoloured until something next draws a frame.

*The other two tests: moved to ticket 51.* They never failed here, in 44 one-worker runs before and after the fix. What
was ruled out is in that ticket.

*Orders run after the fix, one worker:* the default and seeds 1 to 9, 11, 12 and 29. Every pad test passed in all 13. Seeds
2 and 11 failed on a test in `runner.testSandbox.browser.test.ts` that this fix doesn't touch: the repeated timestamps of
ticket 49. It comes and goes: 3 failures in 15 runs after the fix, 0 in 21 before. The human decided to let two frames
share a timestamp (ticket 49, Notes). In the 8 runs since, none failed: seeds 2 and 11 twice, and the default, 4, 12 and
29 once. The last six of those, one for each order, are on the final code, after the review's fixes.

*Suite time* (this cloud machine, nothing else running, old and new code in turn): before, 46.14, 47.20 and 44.35 s
(median 46.14 s, 691 tests); after, 47.74, 45.91 and 44.62 s (median 45.91 s, 692 tests). No cost. Three runs of the old
code hours earlier had a median of 39.46 s, so the machine itself had slowed.

*Code review* (standards and spec, Dec 29 2026)

- Fixed: the focus check after each `clickFirstLine` is now inside it, so the Cmd+Z test, which had none, checks it too.
- Fixed: the guard checked too early that the line had no colour. It now checks after the click. Without its stub it fails
  5 times out of 5 on that check, and with the old word click it times out.
- Fixed: ticket 51 said the input never arrives. The logs show only that the pad doesn't react. It also gave no way to
  force the order of the pair to try first, named one file unclearly, and had old run counts.
- Fixed: these Notes dropped how often the repeated timestamps failed. Restored above.
- Skipped: checking for colour after the typing as well. Monaco colours an edited line at once, idle or not (tried).
- Skipped: the reason is in both the helper's comment and the guard's. Each is read alone.
- Skipped: the guard tests a helper and Monaco's elements. That is what the ticket asked a guard for.
- Skipped: the timestamp commit's body is over three sentences. The human asked for that evidence in it.
- Skipped: the new log path isn't on `main` yet. It arrives with the branch `docs-move-tools-out-of-private`.
