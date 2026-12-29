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

- [x] Run the suite under the tracer until one run fails, up to 40 runs. The tools are in `scripts/measure/trace-tools/` with a README: `node tracesuite.mjs <name>` makes one traced run, and `node failing.mjs <name>` reports what happened around each failed test. Delete the output of runs that pass.
- [ ] Keep the failed run's whole output and its trace. No run failed.
- [ ] For the failed test, report: when its Run was started, when its sandbox's document loaded, how long the compile took if the trace shows it, how many renderers were spinning at that moment, and which tests in other files were running then. No run failed.
- [x] Record how many of the runs failed.
- [x] If 40 runs pass, stop and say so. Don't call it fixed.
- [x] Stop and tell the human: what the trace shows, whether the guess above holds, and a fix that fits. No trace caught a failure; 60 plain runs followed instead (Notes).

**Part 2 (rewritten Dec 24 2026 after the 60 plain runs).** The old part 2 assumed a rare failure in a file's first test. The 60 runs showed something wider.

*What the 60 runs showed*

- 20 of 60 plain `pnpm test` runs failed, 37 failed tests in all. The 41 traced runs earlier the same day all passed.
- **Every failure is one thing:** a Run heard nothing from its sandbox before a 1-second wait or a short cutoff ran out. Most had received only "started", which the page emits itself.
- It is not limited to a file's first test, and it is not one run in fourteen. It was one in three.
- Runs took about 2 s longer from run 14 on, and failed more often. Something else on the machine may have been busy. That is a condition the suite has to survive: Grant works on the machine while agents run.

*The two weaknesses*

1. **A Run's clock starts when its iframe is made.** A sandbox needs a new browser process, and its start has been measured anywhere from 0.01 s to 0.89 s, longer under load. A test's 300 ms cutoff can run out before the sandbox has said a word. The pad's 5 s cutoff loses the same time, and a sandbox that never starts is reported as "your file did not finish loading".
2. **Tests wait 1 second for a Run's events.** `runToTestsDone` in `src/runner/testHelpers.ts` uses `expect.poll`, and so do about 49 waits in the runner's tests. One second is too short for a step that includes starting a process.

*What to build: the runner*

- [x] The sandbox tells the page it is alive as soon as its runtime takes the request, before any user code runs.
- [x] The cutoff counts from that moment, not from when the iframe was made. A file that loops forever is still stopped one cutoff after its sandbox came alive.
- [x] If the sandbox has not said it is alive within a start limit, the Run ends. The start limit is one named constant, proposed at 10 s, and tests can pass a shorter one.
- [x] A Run that ended that way says so truthfully. Proposed status: "The sandbox did not start. Press Run to try again." Proposed test output line: "Tests did not run: the sandbox did not start." It never says the user's file did not finish loading.
- [x] Discarding a Run, or starting the next one, ends a Run that is still waiting for its sandbox.
- [x] Before building, say in a short plan which events change and how: when "started" is emitted, and what a Run that never started emits. Stop for the human's yes on that plan.

*What to build: the tests*

- [x] The runner's test helpers wait for a Run's own end: "tests done", "stopped", or the new did-not-start end. They don't poll for one second. The limit they wait under comes from the start limit and the cutoff, in one place.
- [x] No test's wait is made longer by hand to hide a slow start. A Run that really hangs still fails, and fails by showing "stopped".
- [x] The pad's tests wait on a Run the same way. Their waits for a Run's results use `pollRun` (`68eff7b`), and their runner passes the tests' start limit, which that limit is built from (`19a89a3`). Their waits that are not on a Run keep the plain 1-second `expect.poll` (`0a1928f`).
- [x] Through the runner, with a sandbox supplied at a seam so that no test config changes:
  - one that never comes alive ends as did-not-start after a short start limit;
  - one that comes alive late still gets its whole cutoff.
- [x] No test is skipped or removed. Existing assertions change only where an event's meaning changed under the plan above.

*Proof*

- [x] 60 plain `pnpm test` runs in a row pass, and the count is recorded in the ticket. 60 of 60, Dec 24 2026 (Notes).
- [x] Beyond the count: the suite passes 10 times in a row while eight spinning `node` processes load the machine, and again with a temporary delay of 1.5 s added before each sandbox is made. Record both. Remove the delay afterwards. Spinning: 10 of 10. Delay: 3 of 3, after the human moved it to after the iframe loads and cut the runs to three (Notes).
- [x] Any failed run's whole output is saved first, as `CLAUDE.md` now says. The one failed proof run is `delay-check-1.txt` (Notes).

*Docs*

- [x] The spec's "Runner interface", "Sandbox" and status table say when the cutoff starts and what the start limit does. `GLOSSARY.md`'s Cutoff entry says what it counts from.
- [x] A `DECISIONS.md` entry is drafted as proposed, for the human to approve: the cutoff counts from the sandbox's sign of life, and a start limit covers a sandbox that never comes up. D11, accepted by the human Dec 24 2026.
- [x] Accepted Dec 24 2026, committed in `ca9e049`: `CLAUDE.md` gains one line saying that when `pnpm test` fails, its whole output is saved before it is run again.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If one `pnpm test` run goes over about 30 seconds, stop and tell the human. All three pass on `d7f89bb`; the test run took 22.2 s. No run went over 30 s except the delay probe's, whose extra time is the delay's.

**Notes:**

- **This takes over the core of ticket 20's part 2.** What is left for ticket 20 is the process-limit case: saying "waiting" and trying again by itself. With this ticket in, that case ends as "the sandbox did not start" after the start limit, which is true, where today it blames the user's file.
- **Why 10 s for the start limit:** a removed sandbox's process lasts about 10 s, so a sandbox that landed in a stuck one's process can't start before then. The slowest healthy start measured so far is under 1 s.
- **Committing while the suite is flaky:** if the pre-commit hook's test run fails on a change that can't have caused it, save that output and run the commit again, up to five times. Don't bypass the hook.
- The 20 failed runs' outputs are in `scripts/measure/trace-tools/failures/`.
- The suite takes about 19 s, so 60 runs is about 20 minutes.
- `runner.coldCompiler.browser.test.ts` already waits for the event that says a Run's results are in, with its own 10-second limit, and not for a 1-second poll. Ticket 18's Results say why.
- Ticket 18's Notes list the files that must not be warmed up: `runner.prepareFailure.browser.test.ts`, `Pad.compilerFailure.browser.test.tsx` and `compiler.browser.test.ts`.
- **Part 1, Dec 24 2026: no failure in 41 traced runs.** One check run, then 40 in a row with `node tracesuite.mjs`, on this branch with no code change from `main` at `def33c0` (tickets 15 and 17 merged). Every run passed 408 of 408 tests, in about 19.6 s. Their output was deleted, as the checklist says.
  - Nothing else ran tests meanwhile. The editor was open.
  - At one failure in fourteen, 41 passes in a row would happen about 1 time in 21. So either the rate is lower on today's `main`, or the tracer changes the timing enough to hide it. These runs can't tell which.
  - All the failures seen so far were untraced: 3 of 32 runs on ticket 14's and ticket 15's branches. Untraced `main` passed 15 of 15 on Dec 24, but that was before ticket 15 merged.
  - Not shown, so the guess in "What ticket 15 found" is neither confirmed nor ruled out.
  - The pre-commit hook runs lint, typecheck and tests one after another, so the hook does not add load during the tests.
- **Dec 24 2026, 60 plain `pnpm test` runs in a row: 20 failed.** Run on this branch after `ca9e049` (the CLAUDE.md line, no code change), one after another, with no other tests running. Each failed run's whole output is in `scripts/measure/trace-tools/failures/plain-<run>.txt`.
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
- **Proof, Dec 24 2026, on `db27317`** (the fix, the tests' waits and the docs, all committed):
  - 60 plain `pnpm test` runs in a row: 60 passed, 417 of 417 tests each, 19.3 s to 19.9 s a run (mean 19.6 s).
  - 10 runs with eight spinning `node` processes (each at about 100% of a core): 10 passed, 24.3 s to 25.4 s a run.
  - 1.5 s delay before each sandbox is made (temporary, through `scheduler.postTask` so the fake-timer tests don't freeze it; removed afterwards): one check run, which failed 28 of 417 tests in 86.6 s. Output in `scripts/measure/trace-tools/failures/delay-check-1.txt`. The other 9 runs were not made.
    - 26 are pad tests, in `Pad.browser`, `Pad.collapse`, `Pad.draft` and `Pad.layout`. Each is a plain `expect.poll` on the pad's console or test rows, with its 1-second default, that ran out with nothing shown. This ticket moved only the runner's tests onto `pollRun`; the pad's tests have 38 such waits.
    - 2 are the new tests "is ended by discarding its Run while it waits" and "is ended by the next Run while it waits". Their start limit is 300 ms, so under a delay before the iframe is made the Run ends as "did not start" before any iframe exists, and their wait for one runs out. A real slow start makes the iframe at once, so they don't fail that way without the probe.
    - Every runner test of a Run passed under the delay.
  - After that, on Dec 24 2026: the pad tests' Run waits moved onto `pollRun` (`68eff7b`, 37 of their 38 `expect.poll` calls; the editor-squiggle wait keeps its own 5 s). The human moved the probe's delay to where a real slow start puts it.
  - 1.5 s delay after each sandbox's iframe loads, before the page sends the request, so the iframe exists and "started" is late (temporary, through `scheduler.postTask`; removed afterwards): 3 runs, 3 passed, 417 of 417 tests each, 85.3 s to 85.8 s a run, the extra time all the delay's.
  - 10 further plain `pnpm test` runs in a row, on `d7f89bb`: 10 passed, 417 of 417 tests each. Time per run in seconds: 22.9 · 22.4 · 22.3 · 22.4 · 23.0 · 23.8 · 22.3 · 22.0 · 22.0 · 22.5 (mean 22.6 s), slower than usual for a reason not measured.
- **After the review of PR 20, Dec 25 2026, on `18e41e3`** (the review's fixes, all committed: two more start-limit tests, five waits back on plain `expect.poll`, the pad's tests under the tests' start limit, plainer names and shared test constants):
  - The new test "a sandbox that has said it is alive > is no longer under the start limit: its Run ends once, at the cutoff" was run with `clearTimeout(startLimit)` taken out of the runner. It failed on its assertion: "stopped" was followed by "did not start". With the line back it passes. The other new test, "is not heard once the start limit has ended its Run", fails when the start limit no longer removes the sandbox, and passes with the runner as it is.
  - 20 plain `pnpm test` runs in a row: 20 passed, 419 of 419 tests each. Time per run in seconds, start to exit: 19.8 · 19.8 · 19.9 · 19.8 · 19.4 · 19.7 · 19.4 · 19.7 · 20.0 · 19.9 · 19.8 · 19.7 · 19.7 · 19.6 · 19.5 · 19.6 · 19.7 · 19.8 · 20.0 · 19.7 (mean 19.7 s). Nothing else ran tests meanwhile.
  - 1.5 s delay after each sandbox's iframe loads, before the page sends the request (temporary, through `scheduler.postTask`, as before; removed afterwards): 3 runs, 3 passed, 419 of 419 tests each, in 86.7 s, 86.1 s and 85.8 s. The five waits put back on plain `expect.poll` passed in all three, so none of them depends on a sandbox's start.
