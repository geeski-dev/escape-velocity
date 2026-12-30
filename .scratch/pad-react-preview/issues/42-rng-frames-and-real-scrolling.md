# 42: `rng`, `frames(n)` and tests that really scroll

**What to build:** Hidden tests can make random moves that repeat exactly from one Run to the next, and can test an infinite-scroll component by scrolling it for real.

**Blocked by:** 34 (React in the test sandbox)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** auto

Spec: `.scratch/pad-react-preview/spec.md`. Sections: The test API. User stories: 55, 56. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] `pad:test` gives `react-ts` problems `rng`: a float, an integer below a bound, and a pick from a list. The seed is the same for every Run and every test. It doesn't replace `Math.random` in the user's code.
- [ ] When a test that used `rng` fails, its message ends with the seed.
- [ ] `frames(n)` waits for `n` real animation frames, with the clock installed too.
- [ ] `IntersectionObserver` is the browser's own, never a shim. A made-up infinite-scroll case scrolls for real, waits with `frames(n)` and passes. A wrong solution fails it.
- [ ] MADE-UP-REACT-1 gains a case that uses `rng`.
- [ ] Runner tests: two Runs draw the same sequence; a failing test's message ends with the seed; `frames(n)` resolves with the clock installed.
- [ ] `frames(n)` turns React's act flag off while it waits, as React Testing Library's own waiting helpers do. The infinite-scroll case's reference solution emits no error-level console event.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- That the observer fires, and that every animation frame comes on a page that changes, rests on ticket 49, which corrected the placement ticket 24 chose. If either fails here, stop and tell the human.
- Two animation frames in a row can carry the same timestamp. Ticket 49 saw it on a Linux cloud machine under load (20 of
  2,468 Runs), never on the human's Mac (0 of 4,797). CI runs on Linux. So `frames(n)` counts callbacks, never timestamps.
