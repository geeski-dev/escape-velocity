# 13: Console prints like Node

**What to build:** Console output looks like the terminal the user knows. A nested object, a Map and a seven-item array print as Node prints them, a logged Error never shows its raw stack, and a log inside a loop is cut at 1,000 calls with a notice.

**Blocked by:** 09

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add node-inspect-extracted@3.3.6`.

**Acceptance criteria:**

- [ ] The console entry text module is a thin pure layer over `node-inspect-extracted`'s `format`, with default options. It runs inside the sandbox and replaces the temporary formatting.
- [ ] In Node: for the list of argument sets in "Testing Decisions", seam 3, the text equals the real `util.format` from the local Node. No expected string is written by hand.
- [ ] An Error that is the call's only argument is shown as its name and message, and the console event carries the error.
- [ ] An Error nested in another value or passed alongside other arguments is shown as its name and message only, in Node's form for an error with no stack frames. In Node: an Error inside an object, inside an array and after a string match `util.format` for the same arguments once each Error's stack is set to its name and message.
- [ ] Through the runner: an Error logged on its own gives a console event that carries the error; an Error inside an object and one after a string carry none, and their text has no stack lines.
- [ ] A single entry longer than 10,000 characters is cut with a visible marker. If formatting a value throws, the entry falls back to `String(value)`, then to a fixed placeholder. The console never throws.
- [ ] `console.dir`, `console.table` and `console.trace` are shown as `log` entries of their arguments. Other console methods reach DevTools only.
- [ ] Every captured call is also passed to the sandbox's real console with its original arguments, until the cap.
- [ ] The cap is 1,000 console calls per Run, enforced inside the sandbox. At the cap the sandbox stops sending entries to the page and stops passing calls to DevTools, and emits "output capped" once. The pad's console shows one notice that output was cut, and the same notice is written once to DevTools.
- [ ] Through the runner: the cap sends one notice and then nothing. The Run view shows the notice.
- [ ] Demo, checked by eye in DevTools because the suite can't cover it: logs appear there as live objects, and a logging loop stops there at the cap.
- [ ] The human is asked to approve `DECISIONS.md` entry D7 from the spec's draft. It is committed only once approved.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- **Stop-and-tell.** If the package can't be bundled into the sandbox runtime, or it disagrees with the local Node on a listed case, stop and tell the human. Don't edit the expected value or drop the case.
- Frames for a logged Error arrive in ticket 14.
- A failed test's detail in the test output panel prints zero as `+0` ("expected 3 to equal +0"), where Node prints `0`. The detail is chai's text and doesn't go through the console's formatting, so this ticket's criteria don't change it (spec, "Known gaps").
