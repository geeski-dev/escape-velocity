# 21: The first test of a browser file no longer times out

**What to build:** `pnpm test` gives the same result every time. Today about one full run in fourteen fails on the first test of a browser file, on a wait that runs out. The pre-commit hook then refuses a good commit. Ticket 18 was meant to fix this and did not fully.

**Blocked by:** 15

**Status:** ready-for-agent, in two parts. Part 1 catches a failure and ends in a stop-and-tell. Part 2 is built only after the human answers.

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from failures seen after ticket 18's fix: in PR #17, and on ticket 15's branch on Dec 24 2026.

**Evidence so far (one machine, 11 cores):**

| When | Full `pnpm test` runs | Failed | Which test |
|---|---|---|---|
| Dec 23, ticket 14 | 4 | 1 | `JSU-1.browser.test.ts`, "all pass for the reference solution", after about 3 s. The error text was not saved. |
| Dec 24, ticket 15's branch | 28 | 2 | `runner.stackFrames.browser.test.ts`, "of a load error are the lines in the user's file that threw"; and `JSU-1.browser.test.ts`, "all pass for the reference solution", in the pre-commit hook on a docs-only change |
| Dec 24, `main`, run alternately with 15 of those | 15 | 0 | |

- Each failure is the first test of its file, and each is a wait that ran out.
- In the JSU-1 failure of Dec 24 the Run had received only "started", which the page emits itself. Nothing had come from the sandbox.
- Neither failing test makes a stuck Run.

**What ticket 18 already settled (its Results):**

- Every file that failed then, and both that failed on Dec 24, use `trackRuns` in `src/runner/testHelpers.ts`. Since ticket 18 it makes one whole Run before a file's first test, so a cold compiler is no longer the explanation.
- The waits that fail are `expect.poll` calls, whose default limit is 1 second.
- The pad's tests are not warmed up and wait with `expect.element`, measured at about 15 seconds. They have not failed this way.

**What ticket 15 found that may bear on it (its Notes):**

- A sandbox normally loads in 0.01 s to 0.08 s. While stuck Runs elsewhere in the suite are spinning, that rose to 0.24 s to 0.49 s, and 0.89 s at the slowest.
- The suite still makes stuck Runs. Since ticket 15 their loops end by themselves, but each still spins until then, and one endless loop is left.
- A Run's cutoff, and these tests' 1-second waits, count from when the iframe is made, not from when the sandbox is alive.
- A guess, not shown: a file's first test starts while other files' stuck Runs are spinning, its sandbox starts slowly, and the 1-second wait runs out.

**Part 1: catch one, then stop and tell.** Nothing is committed but this ticket's Notes.

- [x] Run the suite under the tracer until one run fails, up to 40 runs. The tools are in `docs/private/trace-tools/` with a README: `node tracesuite.mjs <name>` makes one traced run, and `node failing.mjs <name>` reports what happened around each failed test. Delete the output of runs that pass.
- [ ] Keep the failed run's whole output and its trace. No run failed.
- [ ] For the failed test, report: when its Run was started, when its sandbox's document loaded, how long the compile took if the trace shows it, how many renderers were spinning at that moment, and which tests in other files were running then. No run failed.
- [x] Record how many of the runs failed.
- [x] If 40 runs pass, stop and say so. Don't call it fixed.
- [ ] Stop and tell the human: what the trace shows, whether the guess above holds, and a fix that fits.

**Part 2: the fix, once agreed.**

- [ ] After the fix, 60 full `pnpm test` runs in a row pass, and the count is recorded here. At one failure in fourteen, 40 passes would still happen by luck about 1 time in 18, and 60 about 1 time in 80.
- [ ] Something beyond the pass count shows the cause is gone, as ticket 18 did with timings and an added delay. Say what in the stop-and-tell.
- [ ] The fix lives in one place. It is not pasted into each test file.
- [ ] No wait is made longer just to hide a slow start. If the fix changes how tests wait, a Run that really hangs must still fail, and fail by showing "stopped".
- [ ] No test is skipped or removed, and no existing assertion changes.
- [ ] If the fix needs a test config edit, say why and ask the human first.
- [ ] Proposed, for the human to accept or strike: `CLAUDE.md` gains one line saying that when `pnpm test` fails, its whole output is saved before it is run again.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If one `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- **Not this ticket:** counting a Run's cutoff from when its sandbox is alive. That is ticket 20's change to the pad. If part 1 shows the suite needs it, say so and stop; don't build it here.
- The suite takes about 19 s, so 60 runs is about 20 minutes.
- `runner.coldCompiler.browser.test.ts` already waits for the event that says a Run's results are in, with its own 10-second limit, and not for a 1-second poll. Ticket 18's Results say why.
- Ticket 18's Notes list the files that must not be warmed up: `runner.prepareFailure.browser.test.ts`, `Pad.compilerFailure.browser.test.tsx` and `compiler.browser.test.ts`.
- **Part 1, Dec 24 2026: no failure in 41 traced runs.** One check run, then 40 in a row with `node tracesuite.mjs`, on this branch with no code change from `main` at `def33c0` (tickets 15 and 17 merged). Every run passed 408 of 408 tests, in about 19.6 s. Their output was deleted, as the checklist says.
  - Nothing else ran tests meanwhile. The editor was open.
  - At one failure in fourteen, 41 passes in a row would happen about 1 time in 21. So either the rate is lower on today's `main`, or the tracer changes the timing enough to hide it. These runs can't tell which.
  - All the failures seen so far were untraced: 3 of 32 runs on ticket 14's and ticket 15's branches. Untraced `main` passed 15 of 15 on Dec 24, but that was before ticket 15 merged.
  - Not shown, so the guess in "What ticket 15 found" is neither confirmed nor ruled out.
  - The pre-commit hook runs lint, typecheck and tests one after another, so the hook does not add load during the tests.
