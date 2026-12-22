# 05: Test API and the runner-owned clock

**What to build:** Hidden tests can now run. Against a one-test fixture problem wired to the text box, Run prints one passed or failed line with its message and detail, and a test that waits an hour of fake time returns at once.

**Blocked by:** 03

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add chai@6.3.0 @sinonjs/fake-timers@15.5.0` and `pnpm add -D @types/chai@5.2.3`.

**Acceptance criteria:**

- [ ] The test API is a real typed module in the app's source: `test(name, fn)`, `expect` and `clock`. Hidden tests import it by a fixed module name, and the compiler maps that name to the sandbox runtime. No `describe`, no hooks.
- [ ] A hidden test imports the user's code as a sibling file, and the compiler bundles the two into one script.
- [ ] The runner takes the problem's hidden test and its `requires`.
- [ ] After "loaded" the runner emits "plan" (test names in registration order), one "test" event per test, then "tests done". Every test runs even if earlier ones fail. A test may return a promise, which is awaited.
- [ ] The user's file is evaluated once per Run.
- [ ] When `requires` lists `clock`, a fresh fake clock is installed before each test and removed after it, whether the test passed, failed or threw. Outside tests the real clock applies. Without `clock` in `requires`, the clock is not available.
- [ ] A failed assertion gives a message and a detail as "Inside a Run" defines them: the message is the one given as `expect`'s second argument, and the detail is chai's text with that message stripped from the front. If chai's text doesn't start with the noted message, the whole text is the message and there is no detail.
- [ ] chai's shortening of long values is off, so a detail shows whole values.
- [ ] A test that fails because code threw gives the error's name and message, no detail, and the error. A thrown value that is not an error object is reported by its formatted text.
- [ ] A file that throws while loading gives a load error and no plan.
- [ ] An infinite loop inside a test, run with a short injected cutoff, gives the plan, then "stopped" with that test never reporting.
- [ ] After "tests done" the sandbox stays alive, and a late real-timer log still arrives. The status reads "Running…" until "tests done", then "Sandbox live".
- [ ] Two fixture problems exist for runner tests: a one-test problem that needs `clock`, and one whose test awaits.
- [ ] Temporary until ticket 09: the pad's text box runs against the one-test fixture's hidden test, and the pad prints each "test" event as one plain console line.
- [ ] The hidden-test fixtures type-check against `@types/chai` 5.2.3 and run in Chromium against chai 6.3.0. That pair is the check the spec names.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- `docs/runner-spike-notes.md`, "What broke along the way", item 7: fake-timers imports Node's `util`, which gave a harmless build warning in the spike.
- Giving console calls a test's name, and uncaught errors, are ticket 09.
