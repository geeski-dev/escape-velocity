# 08: JSU-1: wrong solutions and the bank entry

**What to build:** Every hidden test is proven able to fail, and JSU-1's text now lives in one place: the manifest.

**Blocked by:** 07

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] JSU-1's folder holds wrong solutions. Each one names the exact set of tests it fails.
- [ ] Through the runner in Chromium: each wrong solution fails exactly the tests it names and passes the rest.
- [ ] Together the wrong solutions fail every one of the eight tests.
- [ ] The set covers the bank's three traps for JSU-1 and "no debouncing at all", plus as many more as the rule above needs.
- [ ] For the wrong solution that fails test 2, the detail shows the argument values whole, not cut.
- [ ] Wrong solutions are imported only by tests.
- [ ] The JSU-1 entry in `docs/question-bank.md` is cut down to: its ID and title, a pointer to the manifest, its Tags and Shape, and its design notes (design bar, traps, stretch, redirects, warmups, "seen at").
- [ ] Before the cut, every piece of text being removed from the bank is checked to be present in the manifest.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- Read the bank's traps before cutting the entry. They stay in the bank either way.
