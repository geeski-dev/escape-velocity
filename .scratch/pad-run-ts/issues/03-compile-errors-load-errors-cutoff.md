# 03: Compile errors, load errors and the cutoff

**What to build:** A syntax error shows its file, line and column in the console. A file that throws while loading shows the error. The sandbox is stopped at the cutoff, and the status tells a normal Run from one whose file never finished loading.

**Blocked by:** 02

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] A syntax error gives a "compile error" event with file, line, column and text. No sandbox is created and the Run ends. The console shows it as an error entry with `solution.ts`, line and column.
- [ ] A file that throws while loading gives a "load error" event carrying the error's name and message (frames stay empty until ticket 14). The console shows it as an error entry, and the status then reads "Sandbox live".
- [ ] The cutoff is one named constant, 5,000 ms, and can be passed in. It counts from "started" on the page's real clock.
- [ ] At the cutoff the page removes the iframe and emits "stopped". Nothing arrives after it.
- [ ] A normal Run ends with the status "Sandbox stopped after 5 s".
- [ ] `while (true) {}` at the top level ends with "Stopped after 5 s: your file did not finish loading": "stopped" arrives with no "loaded". The page stays responsive throughout.
- [ ] Runner tests use a short injected cutoff. No test waits 5 seconds.
- [ ] Breakpoint check, done by the human with DevTools open: pause on a breakpoint in user code for longer than the cutoff, then resume. The result is written into the spec's "Known gaps" in place of the line there now: whether the stop fired while paused, what the status read, and whether the pad stayed usable.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- The tests panel's "Tests did not run" messages arrive with the panel in ticket 09.
