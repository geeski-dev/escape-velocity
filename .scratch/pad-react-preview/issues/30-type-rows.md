# 30: Type rows in Test output

**What to build:** On a problem that checks types, a Run also says whether the user's types are right: a "Types check" row for errors in their own files, and one named row for each hidden type test. The runtime results never wait for them.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 28 (Made-up problems open at `/made-up`)

**Status:** done

**Runs:** cloud

**Merge:** human (first parallel wave; changes `vite.config.ts`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker; What the panels show; Config changes; D18. User stories: 65 to 69, 77, 89. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*The check*

- [x] `typecheck` is a capability a problem can require. Only then does a Run check types and emit "types". No other problem ever emits a type event.
- [x] The pure **type checker core** takes the user's files, the hidden type test and the type libraries, and returns the rows. It runs the repo's TypeScript 6.0.3 through a small hand-written host. It never sees the hidden runtime test.
- [x] It runs in a Worker in the page, which stays warm across Runs.
- [x] A check ends with its Run. When a Run is discarded while its check is still running (by a new Run, Stop or the pad going away, and by Reset once ticket 36 makes it discard the Run), the Worker is ended and a new one started, so the old check never holds up the next. After Stop the rows read "Types not checked: you stopped the Run". A Run that doesn't compile has no type rows. A runner test starts a slow check, presses Run again and gets the second Run's rows.
- [x] The **type check options** module holds the spec's one list. The Worker uses all of it, and Monaco every option it also has. A Node test shows the two agree.
- [x] A hidden type test is top-level `typeTest('name', () => { ... }, 'optional hint')` blocks. `typeTest` never runs.
- [x] **Config (`vite.config.ts`), approved by the human on 2026-12-30, so don't ask:** Vite serves the Worker and the type libraries as text.

*The rows, after the runtime rows*

- [x] "Types check" passes when the user's files have no type error. Otherwise it fails and lists each error with its file, line and text. An unused variable or parameter is not an error; an implicit `any` is.
- [x] Each block is a row. It fails on a type error inside it, or on an `@ts-expect-error` line with no error under it. A failed row shows the block's name and the hint, if there is one, and never TypeScript's own text, a position or a line. A Node test puts a wrong property name and a wrong literal in a hidden block and finds neither in any row.
- [x] The rows read "checking…" until they arrive. Test output's summary then reads "5 of 8 passed · checking types", its tab label "5/8 · checking", and the status ends "· checking types" after "tests done". Once they arrive, type rows count in both totals.
- [x] Type rows never switch the bottom panel's tab.

*Proof*

- [x] MADE-UP-TYPES-1 requires `typecheck` and gains a hidden type test and wrong solutions for it. Its reference solution passes every row. Each wrong solution fails exactly the rows listed for it, and one fails only "Types check".
- [x] A Run whose type check is made slow by a deep type still emits "tests done" first.
- [x] The problem data test gains two rules: a problem with a hidden type test requires `typecheck`, and `typeTest` names are unique.
- [x] The checker core has Node tests on the real TypeScript, and the wordings and counts are in the run view's Node tests.
- [x] D18 is committed (approved by the human, 2026-12-30).

- [x] The problem data test gains a third rule: every problem has a hidden runtime test with at least one test.
- [x] **MADE-UP-TYPES-2** is a types-only problem. Its one runtime test is "Your file loads", in a file that says `import './solution'` and imports nothing else from it. A syntax error in the user's file is a compile error there, its reference passes every row, and each wrong solution fails exactly its type rows.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Ticket 31 covers a check that runs too long, one that breaks, and a hidden type test that doesn't load. Until then those cases may leave the rows on "checking…".
- React's types arrive in ticket 35.
- **The decision ticket 26 left here is made** (the human, 2026-12-30): hidden tests and wrong solutions will be checked
  through the type checker's core. Ticket 52 does it, so nothing about the re-exports changes here.

**Build notes (2026-12-31, cloud session):**

- **The extra suite time, about 7 s, is accepted for this ticket** (approved by the human, Dec 31 2026).
- **Suite time**, whole quiet runs on the same cloud machine:

  | | Runs | Median | Tests |
  |---|---|---|---|
  | Before | 45.32, 45.53, 46.18 s | 45.53 s | 752 |
  | After | 51.67, 53.92, 52.28 s | 52.28 s | 831 |

  That adds 6.75 s. `main` run twice more, later the same day, took 46.84 and 46.52 s, so part of it may be the
  machine. Against the median of all five runs of `main` (46.18 s) it adds 6.1 s: over the limit either way.
- After merging ticket 32: one full run, 55.30 s, 849 tests. After ticket 34 too: one full run, 64.23 s, 886 tests, so
  about 9 s more came with ticket 34. Both are cloud times, where only the 5 s rule applies. The suite-speed ticket
  should be the next one, once the time on the human's Mac is known.
- **Test changes, approved by the human on Dec 31 2026:** in `Pad.files.browser.test.tsx`, "runs the current text of
  every file, whichever is open" now expects 6 passed rows, not 3, because MADE-UP-TYPES-1 has 3 type rows. For this
  ticket only, any other test that fails just because of those rows, or because the list of made-up problems got
  longer, may be updated to the exact new value. None needed it, after ticket 34's merge either.
- The first whole version took 56.19 s (one run, in the commit hook). What brought it down: no source map on the type
  libraries in dev (a cold Worker went from about 1.0 to 0.7 s), Monaco's TypeScript loaded by Node and not by Vite in
  one test (5 s under load, now 7 ms), and fewer cold Workers in this ticket's own new tests.
- To save those cold Workers, the runner's eight new type tests became four, with most of their cases merged. The
  made-up problems' browser tests run with the type check off; Node tests check their type rows. No test that was on
  `main` was removed.
- One full run failed before that fix: the new test that Monaco agrees timed out at 5 s. The only later failure was the count of 3
  rows above, after ticket 32's merge.
- Tried and dropped: taking the source map off TypeScript itself. The first try had no effect.
- Not done: one file for both made-up problems' type rows, so that TypeScript loads once. The cloud hook refused the
  command. Their two files took about 1 s each, side by side, so it would not be enough alone.

Decided while building:

- "Types not checked: you stopped the Run" comes from the run view, not from a runner event: a discarded Run's listener
  hears nothing.
- While the check runs there is one placeholder row, because the block names aren't known yet. It counts for nothing.
  After Stop it counts as one row not passed. In "Try it and decide".
- When the tests could not run, such as after a load error, no type rows are shown. In "Try it and
  decide".
- An error outside every block of a hidden type test fails all its blocks, until ticket 31.
- A wrong solution lists its type rows in a field of its own, `failsTypeRows`, so existing assertions stay as they were.

**Code review.** Fixed:

- Discarding an old Run a second time silenced the check of the Run after it, so its rows stayed on "checking…". Both
  reviewers found it. The pad never does this today. A runner test now does, and failed before the fix.
- Comments that were no longer true: who imports MADE-UP-TYPES-1's `solution.ts` and `words.ts`, that nothing follows
  "did not start", that the editor and the type rows can't disagree, whose capabilities the sandbox is sent, and how
  long loading TypeScript takes.
- The glossary's "Capability" now covers `typecheck`. An overlong comment line is wrapped.
- New Node tests: no type rows after each way the tests can fail to run, and the status note when the cutoff cuts a
  test off.
- These Notes said that every later full run passed.

Skipped:

- The two made-up problems' type row tests are alike: ticket 52 changes how wrong solutions are checked, so the shared
  shape is better settled there.
- `fileRules.ts` has the same small pattern for a script's extension twice: one tests a name, the other cuts it.
- `Pad.types.browser.test.tsx` is in the made-up problems' commit: already pushed.
- One "checking…" row, not one for each block: decided above, and in "Try it and decide".

For ticket 52: its list of re-exports to remove doesn't have MADE-UP-TYPES-2's `solution.ts`, which is new here.
