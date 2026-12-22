# 07: JSU-1: manifest, starter, hidden tests and reference solution

**What to build:** The pad runs the real seed problem. The text box opens with JSU-1's starter, which prints eight failed lines on Run, and the project's own checks prove the reference solution passes all eight hidden tests.

**Blocked by:** 05, 06

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Approves two config changes when asked: ESLint with `no-explicit-any` off for the problems area and starters ignored; starters excluded from `tsc`.

**Acceptance criteria:**

- [ ] JSU-1 is one folder in the problems area: a manifest, the starter, the hidden test and a reference solution.
- [ ] The manifest is a typed TypeScript module with the fields in "Problem data", contract notes included. Its text is copied from the JSU-1 entry in `docs/question-bank.md`, not written from memory. No Zod.
- [ ] The starter is the contract's exported signature with an empty body and no return type. It has no lint-disable comments and is treated as text.
- [ ] The hidden test holds the eight tests in "JSU-1's hidden tests", in that order, with unique names. Nothing beyond JSU-1's Core is tested.
- [ ] Every assertion carries a message, given as `expect`'s second argument, that states what was observed and never the cause or the fix.
- [ ] Through the runner in Chromium: the reference solution passes all eight tests.
- [ ] Through the runner in Chromium: the starter compiles, fails all eight tests and produces no load error.
- [ ] Through the runner in Chromium: a file that exports nothing, an empty file and a file that exports another name each give a compile error that names `debounce`.
- [ ] In Node: the starter's text contains the manifest's contract string exactly, ignoring whitespace, and test names are unique.
- [ ] The app bundle includes the manifest, the starter and the hidden test. The reference solution is imported only by tests.
- [ ] The pad is wired to JSU-1 in place of the fixture: the text box opens with the starter, and Run prints eight plain lines.
- [ ] The human is asked to approve `DECISIONS.md` entries D2, D3 and D4 from the spec's drafts. They are committed only once approved.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- The bank entry is not edited in this ticket. Ticket 08 cuts it down.
- The hidden test type-checks against the reference solution, its sibling in the repo.
