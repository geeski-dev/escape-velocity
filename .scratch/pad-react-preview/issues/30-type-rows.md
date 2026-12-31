# 30: Type rows in Test output

**What to build:** On a problem that checks types, a Run also says whether the user's types are right: a "Types check" row for errors in their own files, and one named row for each hidden type test. The runtime results never wait for them.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 28 (Made-up problems open at `/made-up`)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (first parallel wave; changes `vite.config.ts`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker; What the panels show; Config changes; D18. User stories: 65 to 69, 77, 89. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*The check*

- [ ] `typecheck` is a capability a problem can require. Only then does a Run check types and emit "types". No other problem ever emits a type event.
- [ ] The pure **type checker core** takes the user's files, the hidden type test and the type libraries, and returns the rows. It runs the repo's TypeScript 6.0.3 through a small hand-written host. It never sees the hidden runtime test.
- [ ] It runs in a Worker in the page, which stays warm across Runs.
- [ ] A check ends with its Run. When a Run is discarded while its check is still running (by a new Run, Stop or the pad going away, and by Reset once ticket 36 makes it discard the Run), the Worker is ended and a new one started, so the old check never holds up the next. After Stop the rows read "Types not checked: you stopped the Run". A Run that doesn't compile has no type rows. A runner test starts a slow check, presses Run again and gets the second Run's rows.
- [ ] The **type check options** module holds the spec's one list. The Worker uses all of it, and Monaco every option it also has. A Node test shows the two agree.
- [ ] A hidden type test is top-level `typeTest('name', () => { ... }, 'optional hint')` blocks. `typeTest` never runs.
- [ ] **Config (`vite.config.ts`), approved by the human on 2026-12-30, so don't ask:** Vite serves the Worker and the type libraries as text.

*The rows, after the runtime rows*

- [ ] "Types check" passes when the user's files have no type error. Otherwise it fails and lists each error with its file, line and text. An unused variable or parameter is not an error; an implicit `any` is.
- [ ] Each block is a row. It fails on a type error inside it, or on an `@ts-expect-error` line with no error under it. A failed row shows the block's name and the hint, if there is one, and never TypeScript's own text, a position or a line. A Node test puts a wrong property name and a wrong literal in a hidden block and finds neither in any row.
- [ ] The rows read "checking…" until they arrive. Test output's summary then reads "5 of 8 passed · checking types", its tab label "5/8 · checking", and the status ends "· checking types" after "tests done". Once they arrive, type rows count in both totals.
- [ ] Type rows never switch the bottom panel's tab.

*Proof*

- [ ] MADE-UP-TYPES-1 requires `typecheck` and gains a hidden type test and wrong solutions for it. Its reference solution passes every row. Each wrong solution fails exactly the rows listed for it, and one fails only "Types check".
- [ ] A Run whose type check is made slow by a deep type still emits "tests done" first.
- [ ] The problem data test gains two rules: a problem with a hidden type test requires `typecheck`, and `typeTest` names are unique.
- [ ] The checker core has Node tests on the real TypeScript, and the wordings and counts are in the run view's Node tests.
- [x] D18 is committed (approved by the human, 2026-12-30).

- [ ] The problem data test gains a third rule: every problem has a hidden runtime test with at least one test.
- [ ] **MADE-UP-TYPES-2** is a types-only problem. Its one runtime test is "Your file loads", in a file that says `import './solution'` and imports nothing else from it. A syntax error in the user's file is a compile error there, its reference passes every row, and each wrong solution fails exactly its type rows.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Ticket 31 covers a check that runs too long, one that breaks, and a hidden type test that doesn't load. Until then those cases may leave the rows on "checking…".
- React's types arrive in ticket 35.
- **The decision ticket 26 left here is made** (the human, 2026-12-30): hidden tests and wrong solutions will be checked
  through the type checker's core. Ticket 52 does it, so nothing about the re-exports changes here.
