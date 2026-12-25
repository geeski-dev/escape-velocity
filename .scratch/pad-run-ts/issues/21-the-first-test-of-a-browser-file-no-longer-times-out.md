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
- [x] Accepted Dec 24 2026, committed in `ca9e049`: `CLAUDE.md` gains one line saying that when `pnpm test` fails, its whole output is saved before it is run again.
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
- **Dec 24 2026, 60 plain `pnpm test` runs in a row: 20 failed.** Run on this branch after `ca9e049` (the CLAUDE.md line, no code change), one after another, with no other tests running. Each failed run's whole output is in `docs/private/trace-tools/failures/plain-<run>.txt`.
  - Time per run in seconds (F = failed): 1 19.9 · 2 19.9F · 3 19.6 · 4 19.7 · 5 19.7 · 6 20.1 · 7 19.8 · 8 20.1 · 9 19.9 · 10 20.2F · 11 19.8 · 12 19.7 · 13 19.6F · 14 21.4 · 15 21.9F · 16 22.0F · 17 22.3 · 18 22.1F · 19 22.1 · 20 21.9 · 21 22.5 · 22 22.7F · 23 22.4F · 24 23.1F · 25 23.2F · 26 23.1 · 27 23.0 · 28 22.3 · 29 22.1 · 30 21.9F · 31 22.0 · 32 21.9F · 33 22.0 · 34 22.2F · 35 22.3F · 36 22.4F · 37 22.7F · 38 20.0 · 39 22.4 · 40 22.0F · 41 22.1 · 42 22.1 · 43 22.1 · 44 21.9F · 45 21.8 · 46 21.9F · 47 22.1 · 48 22.0 · 49 22.0 · 50 21.9 · 51 22.2 · 52 21.9 · 53 21.6 · 54 21.9 · 55 21.8 · 56 21.8 · 57 21.8 · 58 22.1 · 59 21.9 · 60 21.8F
  - Runs 1 to 13 took 19.8 s on average and 3 failed. Runs 14 to 60 took 22.1 s and 17 failed. Those runs were slower; the cause was not measured. After the runs, a VS Code renderer was using about 1.1 cores.
  - 37 tests failed in all. Failed tests, with the runs they failed in:
    - `JSU-1.browser.test.ts`, "all pass for the reference solution", first test of its file: runs 15, 18, 25, 35, 36, 37, 40, 44, 60 (9).
    - `runner.hiddenTests.browser.test.ts`, "emits "plan", a "test" for each test and "tests done", after "loaded"", first: 18, 22, 24, 25, 30, 32, 44, 46, 60 (9).
    - `runner.stackFrames.browser.test.ts`, "of a load error are the lines in the user's file that threw", first: 16, 23, 34, 35, 44, 46 (6).
    - `runner.browser.test.ts`, "a Run > emits "started", each console call, "loaded", then an empty "plan" and "tests done"", second test of its file and its first to make a Run: 16, 37, 46, 60 (4).
    - `runner.hiddenTests.browser.test.ts`, "runs every test, in the order registered, even after one fails", second: 15, 36 (2).
    - `runner.browser.test.ts`, "a Run > reports each console level", third: 15, 40 (2).
    - `runner.stackFrames.browser.test.ts`, "of an error thrown in a test are every line in the user's file, in stack order, and none in the hidden test", second: 36 (1).
    - `runner.browser.test.ts`, "a microtask that never ends > does not take a "load error" with it": 2, 10 (2).
    - `runner.browser.test.ts`, "a microtask that never ends > does not take "loaded" with it": 13 (1).
    - `runner.browser.test.ts`, "discarding a Run > happens when the next Run starts: the earlier sandbox is removed and silenced": 13 (1).
  - Error text, by kind:
    - Every failure in runs 15 to 60 is an `expect.poll` that ran out ("Matcher did not succeed in time") with the Run having received only "started": "expected [ { type: 'started' } ] to deep equally contain { type: 'tests done' }", or, in the stack-frame tests, "expected [ 'started' ] to include 'load error'" and "… to include 'test'".
    - Runs 2 and 10: a Run with a 300 ms cutoff ended "started", "stopped", with no "load error" between: "expected [ { type: 'started' }, …(1) ] to deeply equal [ { type: 'started' }, …(2) ]". Its sandbox did not report within 300 ms of its iframe being made.
    - Run 13: the same for "does not take "loaded" with it" ("expected [ { type: 'started' }, …(1) ] to deeply equal [ { type: 'started' }, …(3) ]"), and "discarding a Run" timed out waiting for the second Run's log: "expected [ { type: 'started' } ] to deep equally contain { type: 'console', level: 'log', …(3) }".
  - So it is no longer only the first test of a file, and no longer about one run in fourteen. The 41 traced runs earlier the same day, on the same code, all passed.
