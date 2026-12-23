# 09: Tests panel, Run view and console grouping

**What to build:** The user sees a real tests panel. The starter shows eight failed rows, each with its name, the label "failed" and its message, and "0 of 8 passed". None has a detail: the starter makes every test fail on a thrown error, and a thrown error has no detail. Logs made during a test sit under that test's name, and the panel says plainly when the tests did not run.

**Blocked by:** 03, 07

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The Run view is a pure module that turns the runner's events into what the console and tests panel display. It is tested in Node against the tables in "What the panels show".
- [ ] The Run view grows from `src/pad/runView.ts`, which already holds the status and the console entries, with Node tests (ticket 05). `Pad.tsx` takes nothing from inside the runner but `runner.ts`.
- [ ] The tests panel shows every row of its table: "Run to see results" before the first Run, the three "Tests did not run" messages (compile error, load error, stopped while the file was still loading), and a flat list in plan order with "N of M passed".
- [ ] Test labels are exactly: passed, failed, timed out, not run. When the cutoff comes mid-tests, the first test without a result is "timed out" and later ones are "not run".
- [ ] A failed test shows its message, then its detail as a quieter second line when there is one.
- [ ] The status line shows every state in its table.
- [ ] The plain console lines for test events from ticket 05 are removed.
- [ ] A console call carries a test's name only while that test is in progress, from the moment its function is called until it settles. Through the runner: a log before the tests, one after a test has settled and a late real-timer log carry none; a log inside a test carries that test's name.
- [ ] Entries with a test name appear under a heading with that name, shown only if the test logged. Entries are in arrival order, and an ungrouped entry that arrives mid-test closes that test's group.
- [ ] The runner emits "uncaught" for an uncaught error and for an unhandled rejection. It never carries a test name and never changes a test's result. Through the runner: one of each leaves every test's result as it was. The console shows each as an ungrouped error entry.
- [ ] Pressing Run clears the previous results and the console at once. Clear empties the console and leaves the tests panel alone.
- [ ] The source of a hidden test appears nowhere in the pad.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- Known imprecision, recorded in the spec: a real timer that fires while an awaiting test is in progress logs under that test's name. Don't try to fix it here.
