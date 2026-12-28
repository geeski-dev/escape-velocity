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
- [ ] A kept guard, if one can be found cheaply: a test that fails when the state is left behind. If none can, the
      Notes say why.
- [ ] The browser project with one worker passes in the default order and in at least 10 shuffled orders, seeds 11
      and 29 included. Note the seeds.
- [ ] "is undone by Cmd+Z" is seen failing in some order before the fix, on Linux (a cloud session) or on the Mac, or
      the Notes say it couldn't be.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after, as the median of three
      quiet runs (D22).

**Notes:**
