# 18: Browser tests don't time out on a cold compiler

**What to build:** `pnpm test` gives the same result every time. Today the first test of a browser file sometimes times out, because its wait includes loading the compiler. The pre-commit hook then refuses a good commit.

**Blocked by:** 07

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Terms follow `GLOSSARY.md`.

This ticket is not in the spec. It comes from the review of ticket 07's PR (#8).

**Evidence so far (Dec 22 2026, one machine):**

| Where | Full `pnpm test` runs | Runs that failed |
|---|---|---|
| Ticket 07's branch | 14 | 4 |
| `main` at 9e6f8e3, before ticket 07 | 14 | 1 |

- On the branch, 5 tests failed across the 4 runs. Each was the first test of its browser file, in three files:
  - `src/problems/JSU-1/JSU-1.browser.test.ts`: 3 times
  - `src/runner/runner.hiddenTests.browser.test.ts`: once
  - `src/runner/runner.importsAndExports.browser.test.ts`: once
- On `main`, the one failure was the first test of `runner.hiddenTests.browser.test.ts`.
- Every failure was an `expect.poll` that ran out of time. Its default limit is 1 second.
- The two sets of runs were made at different times and the machine's load was not controlled, so they don't show that the branch made it worse. Ticket 07 did add one more file that can fail this way.

**Likely cause, not yet proven:** each browser file gets a fresh page, so its first Run also loads esbuild-wasm. In one failure only "started" had arrived when the second was up, so loading and compiling had used most of it. How the time splits between the two was not measured.

**Acceptance criteria:**

- [ ] Before any fix, 20 full `pnpm test` runs are made and the number that failed is recorded in this ticket.
- [ ] After the fix, 20 full `pnpm test` runs in a row pass. That count is recorded here too.
- [ ] The fix lives in one place, such as a shared setup step that waits for the compiler. It is not a warm-up pasted into each test file. If it needs a test config edit, say why and ask the human first.
- [ ] No existing test's timeout is raised and no existing assertion changes. The new cold test below is the one exception: it has its own explicit limit of several seconds, because it is the only test allowed to wait for a cold start.
- [ ] One test starts a Run on a cold compiler on purpose and checks that it works. A comment says why it exists: with the others warmed up, nothing else would cover it.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If one `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

These come from reading the code. None was tried.

- **A setup step for every browser file would break some of them.** A page can start the compiler only once (`startCompiler` in `src/runner/compiler.ts`). `runner.prepareFailure.browser.test.ts` and `Pad.compilerFailure.browser.test.tsx` need that start to fail, and `compiler.browser.test.ts` starts esbuild itself.
- **`trackRuns` in `src/runner/testHelpers.ts` may be the one place.** All three files that failed use it, and changing it needs no config edit.
- **The cold test must not become the next flaky one.** It needs a page where nothing has warmed the compiler, so probably its own file. It can start the Run first, then wait for `prepare()`, which shares the same start, and only then poll for events. (It was built another way: see Results.)

**Results (Dec 22 2026, same machine, nothing else started during the runs):**

| Full `pnpm test` runs | Failed | First test of `JSU-1`, `hiddenTests` and `importsAndExports` |
|---|---|---|
| 20 before the fix | 1 | 412 to 1,324 ms |
| 20 after the fix | 0 | 53 to 363 ms |
| 20 more on the final code, after the review's changes | 0 | 53 to 366 ms |

- The one failed run had two failures: the first tests of `runner.hiddenTests.browser.test.ts` and `JSU-1.browser.test.ts`.
- With 1 failure in 20 before, 40 passes could still be luck (about 1 in 8). Two things say more: the shorter times above, and a temporary 1.5 s delay added to the compiler's start. With the delay, 5 tests in the three files failed before the fix and none after.
- **The likely cause above was only part of it.** In 4 full runs with a temporary timing test, loading esbuild-wasm took 170 to 190 ms, the first compile 200 to 445 ms and the first sandbox 220 to 505 ms.
- So `trackRuns` makes one whole Run before a file's first test. Waiting for `prepare()`, as the notes suggest, would have left most of the delay.
- The cold test (`runner.coldCompiler.browser.test.ts`) took 803 to 1,116 ms in all. It waits for the event that says the Run's results are in, not for `prepare()` and then a poll. By the split above, that poll would have had to cover about 420 to 950 ms, too close to its 1 second.
- The cold test has its own 10-second limit, longer than the runner's 5-second cutoff, so a Run that hangs fails by showing "stopped". It also passed with a temporary 4 s delay added to the compiler's start.
- The pad's tests are not warmed up. They wait for the compiler with `expect.element`, which was measured to wait about 15 seconds, not 1.
