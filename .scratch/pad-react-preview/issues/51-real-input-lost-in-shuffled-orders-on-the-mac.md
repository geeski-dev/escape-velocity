# 51: Real input lost in shuffled orders on the Mac

**What to build:** two pad tests pass on the Mac whatever order Vitest runs the browser test files in. Today, in shuffled
orders with one worker, a real click and a real key press have no effect on the pad, and each test times out. The user
sees no change in the pad.

**Blocked by:** none.

**Status:** needs-triage

**Runs:** local (they have only failed on the Mac, in shuffled one-worker orders)

**Merge:** human (a flaky test on the Mac, not triaged)

**The tests,** both in `Pad.browser.test.tsx`:

- "a Run" › "lets clicks through to the pad while its test sandbox is drawn over the window"
- "a Debug Run" › "is discarded by" the Run shortcut (one case of an `it.each`)

They were two of ticket 50's three. That ticket found and fixed the third, "is undone by Cmd+Z", and its cause doesn't
explain these.

**The command:**

```
pnpm exec vitest run --project chromium --maxWorkers=1 --sequence.shuffle.files --sequence.seed=11
```

Seed 29 failed the same way. Without the two `--sequence` options, the default order, both pass.

**Seen so far** (from the Mac's logs of Dec 28 2026, Chromium 161.0.8219.4: seeds 11 and 29 on ticket 49's branch, and
seed 11 on `main` at `8484ed7`). All three runs show the same thing:

- **The click test:** the click on Run works and the Run ends. The next click, on the editor, returns in about 50 ms, but
  the editor never gets the focus: 14.7 s later it is still on the page's body.
- **The shortcut test:** Ctrl+Enter is sent in about 10 ms, but no Run starts. The Debug Run's status never changes.
- So the input is sent, and the pad doesn't react for over 14 s. Where the input goes, the logs don't show. In both tests
  a sandbox is on the page at that moment.
- Logs: `scripts/measure/trace-tools/flake-900x600/evidence/mac-dec28/` (`one-worker-11.txt`, `one-worker-29.txt`,
  `main-seed11.txt`).

**Ruled out,** in ticket 50's cloud session (Linux, Dec 29 2026):

- **The file order alone.** At seeds 11 and 29 Linux ran the same 21 files in the same order as the Mac, and both tests
  passed in all 9 runs. They passed in all 44 one-worker runs there, over 18 shuffled orders and the default one.
- **Ticket 50's cause, a tab that never finds itself idle.** Each test passed 25 of 25 repeats in a tab broken that way,
  and both passed with idle callbacks blocked. That was on Linux, not on the Mac.
- **Ticket 49's new placement of the sandbox.** `main` failed the same way before it.

**Not known:** which earlier file leaves the state behind, what it is, and why only the Mac shows it. A guess: the
browser still sends real input to a sandbox, one that is gone or the live one. `runner.testSandbox.browser.test.ts` gives
a sandbox the focus, and it runs before `Pad.browser.test.tsx` in both failing orders. In the default order
`Pad.browser.test.tsx` ran first on Linux; the Mac's log doesn't show its order. Ticket 49 also found that a second copy
of `runner.testSandbox.browser.test.ts` in the same tab fails its focus checks on the Mac.

**Where to start:** on the Mac, run that pair in one tab. Seed 3 puts `runner.testSandbox` first (checked on Linux, where
both files pass; `--reporter=verbose` shows the order):

```
pnpm exec vitest run --project chromium --maxWorkers=1 --reporter=verbose --sequence.shuffle.files --sequence.seed=3 src/runner/runner.testSandbox.browser.test.ts src/pad/Pad.browser.test.tsx
```

If the two tests fail, the pair is found. If not, halve the files that come before `Pad.browser.test.tsx` at seed 11.

**Acceptance criteria:**

- [ ] The file, or the pair of files, that makes the two tests fail is found. The Notes say what state it leaves behind
      and how that was shown.
- [ ] The cause is fixed: the earlier file cleans up, or the test sets the state it needs. No timeout is raised, and no
      test is retried, skipped or weakened.
- [ ] If the cause is in the app and not in the tests, stop and tell the human: a user's click or key could be lost too.
- [ ] A kept guard, if one can be found cheaply. If none can, the Notes say why.
- [ ] On the Mac, the browser project with one worker passes in the default order and in at least 10 shuffled orders,
      seeds 11 and 29 included. Note the seeds.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after, as the median of three quiet
      runs (D22).

**Notes:**
