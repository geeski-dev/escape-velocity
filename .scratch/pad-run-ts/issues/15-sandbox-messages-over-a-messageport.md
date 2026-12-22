# 15: Sandbox messages travel over a MessagePort

**What to build:** A log made just before the file hangs still shows in the console. `console.log('here'); while (true) {}` shows `here`, and the Run then ends "Stopped after 5 s: your file did not finish loading". The sandbox reports to the page over a `MessagePort`, which Chromium delivers at once; a window message waits until the running script yields, and a stuck script never does.

**Blocked by:** 04

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] Each Run has its own `MessageChannel`. The page transfers one port to the sandbox with the Run's request, and the sandbox sends every event on that port.
- [ ] Through the runner, with a short injected cutoff: `console.log('before'); while (true) {}` gives "started", the console event, then "stopped", with no "loaded".
- [ ] Through the pad: the same code shows `before` in the console and ends with the status "Stopped after 5 s: your file did not finish loading".
- [ ] Through the runner, with a short injected cutoff: `Promise.resolve().then(() => { while (true) {} })` gives "started", "loaded", then "stopped". With `throw new Error('x')` on the next line it gives "started", the "load error", then "stopped".
- [ ] The page still accepts an event only from the current Run. The two tests under "messages to the page" are rewritten to prove it for the port: a recorded payload posted to the page's window is ignored, and a second Run's sandbox can't speak for the first.
- [ ] The Run's identifier stays unless the human agrees to drop it. Either way, the "Sandbox" line about which messages the page accepts is updated to say how the port does that job.
- [ ] Discarding a Run and the cutoff still silence it: nothing arrives after discard or after "stopped".
- [ ] Every runner and pad test that existed before this ticket still passes, with the iframe's sandbox attributes and the Content Security Policy unchanged.
- [ ] Manual check, done by the human with DevTools open: run a file with several `console.log` calls and then a `debugger;` line, and stay paused for longer than the cutoff. The logs made before the pause reach the console. The result is written into the spec's "Known gaps", in the breakpoint entry.
- [ ] The "Known gaps" entry about a log made just before an infinite loop is removed from the spec, with its line about a lost "loaded" or "load error".
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- **Evidence.** Probed on Dec 21 2026 in Playwright 1.66.1's Chromium 161, with a sandboxed `srcdoc` iframe: a `parent.postMessage` made just before `while (true) {}` never arrived, and a message sent at the same point on a transferred `MessagePort` did. The result was the same in full Chromium and in the headless shell with `--site-per-process`. The probe was a throwaway script and is not in the repo.
- The lost "loaded" and "load error" were found in the review of ticket 03 on Dec 22 2026 (spec, "Known gaps"). The port has not been probed with a loop in a microtask; the criterion above is the check.
- The probe sent one message before the loop. Many messages in a row, their order, and the console cap (ticket 13) were not checked.
- The breakpoint check of Dec 22 2026 (spec, "Known gaps") lost every log made before a `debugger;` pause that outlasted the cutoff. A pause holds the script as a loop does, so the port is expected to fix this too; the manual check above is the proof.
- **Stop-and-tell.** If a message on the port does not arrive before a hang in the test browser, or the sandbox or the policy would have to be loosened, stop and tell the human.
- `DECISIONS.md` D1 says results return by `postMessage`. A port's `postMessage` still fits that wording, so no new entry is expected; say so if the build shows otherwise.
- Blocked by 04 so that it is built under the network policy.
