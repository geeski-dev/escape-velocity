# 30: Type rows in Test output

**What to build:** On a problem that checks types, a Run also says whether the user's types are right: a "Types check" row for errors in their own files, and one named row for each hidden type test. The runtime results never wait for them.

**Blocked by:** 25 (New layout: side panel, editor and bottom panel); 28 (Made-up problems open at `/made-up`)

**Status:** ready-for-agent

**Runs:** cloud

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Type checker; What the panels show; Config changes; D18. User stories: 65 to 69, 77, 89. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*The check*

- [ ] `typecheck` is a capability a problem can require. Only then does a Run check types and emit "types". No other problem ever emits a type event.
- [ ] The pure **type checker core** takes the user's files, the hidden type test and the type libraries, and returns the rows. It runs the repo's TypeScript 6.0.3 through a small hand-written host. It never sees the hidden runtime test.
- [ ] It runs in a Worker in the page, which stays warm across Runs.
- [ ] The **type check options** module holds the spec's one list. The Worker uses all of it, and Monaco every option it also has. A Node test shows the two agree.
- [ ] A hidden type test is top-level `typeTest('name', () => { ... })` blocks. `typeTest` never runs.
- [ ] **Ask first (config):** Vite serves the Worker and the type libraries as text.

*The rows, after the runtime rows*

- [ ] "Types check" passes when the user's files have no type error. Otherwise it fails and lists each error with its file, line and text. An unused variable or parameter is not an error; an implicit `any` is.
- [ ] Each block is a row. It fails on a type error inside it, or on an `@ts-expect-error` line with no error under it. Its messages never give a position or a line from the hidden file.
- [ ] The rows read "checking…" until they arrive. Test output's summary then reads "5 of 8 passed · checking types", its tab label "5/8 · checking", and the status ends "· checking types" after "tests done". Once they arrive, type rows count in both totals.
- [ ] Type rows never switch the bottom panel's tab.

*Proof*

- [ ] MADE-UP-TYPES-1 requires `typecheck` and gains a hidden type test and wrong solutions for it. Its reference solution passes every row. Each wrong solution fails exactly the rows listed for it, and one fails only "Types check".
- [ ] A Run whose type check is made slow by a deep type still emits "tests done" first.
- [ ] The problem data test gains two rules: a problem with a hidden type test requires `typecheck`, and `typeTest` names are unique.
- [ ] The checker core has Node tests on the real TypeScript, and the wordings and counts are in the run view's Node tests.
- [ ] D18 is committed once the human approves it.

*A decision left by ticket 26*

- [ ] **Decide (the human):** whether hidden tests and wrong solutions are type-checked through the type checker's core, with the reference files resolved virtually and a wrong solution's files laid over them (ticket 28's step). If so, the one-line re-exports beside hidden tests go, JSU-1's `solution.ts` first, and the spec's "Problem data" list and D16 lose their temporary line. If not, the re-export stays, both lose the word "temporary", and this ticket says how a wrong solution that imports a file it doesn't change is type-checked.

- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- Ticket 31 covers a check that runs too long, one that breaks, and a hidden type test that doesn't load. Until then those cases may leave the rows on "checking…".
- React's types arrive in ticket 35.
- **Why the decision above is here (the human, Dec 26 2026; made a checkbox Dec 27 2026):** since ticket 26, a one-line re-export makes a hidden test type-check. That is fine for JSU-1, but it costs one extra file per imported file in every problem, and it doesn't cover a wrong solution that imports a file it doesn't change. If the core takes over, the re-exports need never be part of the format the content skill writes.
