# 52: Check hidden tests and wrong solutions with the type checker's core

**What to build:** A problem folder no longer needs a one-line re-export beside its hidden test for every file the test imports. The repo's own tests check the types of each problem's hidden test and wrong solutions instead. The user sees no change in the pad.

**Blocked by:** 30 (Type rows in Test output); 34 (React in the test sandbox); 35 (React types in the editor and the type rows)

**Status:** ready-for-agent

**Runs:** local (edits `tsconfig.app.json`, which the hook refuses in a cloud session)

**Merge:** human (changes `tsconfig.app.json`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Problem data; Type checker; D16; D18. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] **First:** a Node test runs the type checker core over every problem, real and made-up. It checks the hidden test against the reference files, and each wrong solution with its files laid over the reference files (ticket 28's step). It is green before anything is removed.
- [ ] That test fails on a type error put into a hidden test, and on one put into a wrong solution. A wrong solution that imports a file it doesn't change passes.
- [ ] Only the repo's tests give the core a hidden runtime test. A Run never does (D18).
- [ ] The one-line re-exports are gone: JSU-1's `solution.ts`, MADE-UP-TYPES-1's `solution.ts` and `words.ts`, and any that tickets 34 and 35 added.
- [ ] **Config (`tsconfig.app.json`), approved by the human on 2026-12-30:** its `exclude` list gains each problem's hidden test and its wrong solutions' folders, and nothing else in it changes. `wrongSolutions/index.ts` stays checked by `tsc`.
- [ ] The spec's "Problem data" list loses its "Temporary" line. D16 is not edited: D18 already records the change.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s.

**Notes:**

- **Why (the human, 2026-12-30):** a re-export costs one extra file for each imported file in every problem, and it doesn't cover a wrong solution that imports a file it doesn't change. This way the re-exports are never part of the format the content skill writes.
- **Cost:** the editor and `pnpm typecheck` no longer check hidden tests and wrong solutions. The Node test does.
- It isn't part of ticket 30 so that ticket 30 can run in the cloud without stopping.
