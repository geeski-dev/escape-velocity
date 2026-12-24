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
- The lost "loaded" and "load error" were found in the review of ticket 03 on Dec 22 2026. This ticket removed their "Known gaps" entry from the spec. The port has not been probed with a loop in a microtask; the criterion above is the check.
- The probe sent one message before the loop. Many messages in a row, their order, and the console cap (ticket 13) were not checked.
- The breakpoint check of Dec 22 2026 (spec, "Known gaps") lost every log made before a `debugger;` pause that outlasted the cutoff. A pause holds the script as a loop does, so the port is expected to fix this too; the manual check above is the proof.
- **Stop-and-tell.** If a message on the port does not arrive before a hang in the test browser, or the sandbox or the policy would have to be loosened, stop and tell the human.
- `DECISIONS.md` D1 says results return by `postMessage`. A port's `postMessage` still fits that wording, so no new entry is expected; say so if the build shows otherwise.
- Blocked by 04 so that it is built under the network policy.

**The stuck-sandbox leak (found Dec 23 2026, while building this ticket).** The ticket was parked on it, with four new tests skipped. They run since Dec 24 2026, when the stuck-Run tests moved to loops that end (see "With loops that end" below). The leak itself is not fixed.

- **What.** When a Run's file is stuck in a loop, the cutoff removes its iframe but the loop doesn't stop. The sandbox's renderer process keeps one core busy for about 10 s after its Run has stopped, then exits by itself, in desktop Chrome and in the test browser alike. The port did not cause this: in the test browser the old code does the same.
- **How it was measured.** A throwaway browser test, not in the repo, made four Runs of `console.log('b'); while (true) {}` one after another, each with a 300 ms cutoff, waited for each "stopped", then waited 8 s more. Meanwhile a shell loop sampled `ps -Ao pid,time,command`, kept only Playwright's Chromium renderers (`ms-playwright` and `type=renderer` in the command) and logged each one's CPU time.
  - An earlier pass sampled `%CPU` instead, every 0.5 s, counting renderers above 50%. macOS gives `%CPU` as a decaying average, so the CPU-time pass is the one to trust; both showed the same thing.
- **Numbers, new code (this ticket's runner).** From 6 s to 12 s after the run began, after all four Runs had stopped, four renderers each gained about 2 s of CPU time every 2 s, so each was using a full core. One of them went 2.92 s, 4.96 s, 7.01 s, 9.06 s. The `%CPU` pass showed four renderers above 50% for the whole 8 s wait, and none once the browser closed.
- **Numbers, old code (`runner.ts` and `runtime.ts` as before this ticket).** One CPU-time sample, 8 s in (the next came after the browser had closed): four renderers at 5.8 s to 6.7 s each, the same as the new code at that point. The `%CPU` pass matched the new code's.
- **What it does to `pnpm test`.** This machine has 11 cores. Before this ticket the suite made 8 stuck Runs (1 line used by 2 tests in `runner.browser.test.ts`, 2 in `runner.hiddenTests.browser.test.ts`, 4 in `Pad.browser.test.tsx`), and this ticket adds 4, making 12.
  - Old code: 3 of 3 full runs green, 19.2 s to 20.9 s.
  - New code with the four tests: 2 of 2 full runs failed, 3 tests each, different tests each time (two pad tests of the test output panel, "discarding a Run … when the next Run starts", "an error that nothing catches", and the new "does not take a load error" test). One run took 27.1 s. The two ticket files alone, run twice: one failure ("the Clear button"), then green.
  - New code with the four tests skipped: 2 of 2 full runs green, 18.8 s and 18.9 s.
  - These runs suggested that the busy cores cause the failures. The later measurements below do not support that.
- **Desktop Chrome (measured Dec 23 2026): the renderer stays busy for about 10 s after the Run stops, then exits by itself.** Nothing was fixed or changed to measure this.
  - **Method.** Throwaway scripts, not in the repo, drove the installed Google Chrome 159.0.8154.113 through Playwright (`channel: 'chrome'`, headed). The pad was this branch's production build, served from 127.0.0.1. The stuck file was an exported empty `debounce`, then `while (true) {}` at the top level. `ps` gave the CPU time of each renderer that was a child of that Chrome.
  - **Flags.** Seven Playwright defaults that might change how a busy renderer is treated were left out: `--disable-hang-monitor`, `--disable-renderer-backgrounding`, `--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-ipc-flooding-protection`, `--disable-back-forward-cache` and `--disable-field-trial-config`. Its other defaults stayed. The first script also ran with `--no-sandbox`, another default; the second ran without it.
  - **One normal Run, first script, sampled every 2 s.** No renderer stayed busy in the 30 s after it stopped. The most any gained was 0.3 s.
  - **One stuck Run, first script.** Its renderer gained 1.0 s of CPU time per second, was last seen 8.3 s after the stop and was gone by the next sample. Nothing was busy for the rest of the 3 minutes.
  - **Three stuck Runs in a row, first script.** The busy renderers overlap but don't pile up: each Run had its own, and each was gone within about 11 s of its stop.
  - **Reload and close, second script, sampled every 0.5 s.** In the first script the renderers had exited before the reload, so this was measured again: three stuck Runs, then at once a reload, a tab close or nothing, twice each. Two renderers were still busy at that moment every time. Neither action freed a core sooner. All 18 renderers exited 9.8 s to 10.3 s after their own Run's stop, having used 14.5 s to 15.0 s of CPU time each.
  - Closing Chrome left none of its processes running, after either script.
- **Test browser, one stuck Run (measured Dec 23 2026): it exits by itself too, and the flags make no difference.** Playwright's Chromium (build 1260, headless, as the suite runs it), sampled every 0.5 s, with a limit of 60 s after the stop.
  - Playwright's default flags: gone 10.2 s and 10.1 s after the stop.
  - The seven flags listed above removed: gone 10.2 s both times. With no difference, no single flag was tried.
  - Each used 1.0 s of CPU time per second until it went. The first measurement waited only 8 s after the last stop, so it could not see this.
- **Do busy cores cause the suite's failures? The numbers do not support it.** `pnpm test` was run whole while sampling, with the four tests un-skipped (not committed) and skipped.
  - **Un-skipped: 4 of 4 runs failed**, with 3, 3, 2 and 2 failures, in about 26 s each. **Skipped: 8 of 8 green**, in about 19 s each.
  - **Most renderers busy at once (at least half a core each): 10, both ways.** Both reach it about 6 s in, as the test files start, so the peak does not separate them. What does is the stretch from about 15 s: up to 10 busy un-skipped against 8 skipped, and 10 stuck renderers alive at once against 7.
  - **Which tests failed.** None was one of the four un-skipped ones. Where the times were recorded (4 of the 10 failures), each fell between about 15 s and 22 s, in that stretch, and each was a wait that ran out.
    - Pad: "shows the message of a failed assertion, then its detail as a quieter line" (twice), "shows no detail when a test failed because code threw, and then where in the file it threw" (twice), "sit under that test's name, apart from the ones made during none" (once).
    - Runner: "can't come from another Run's sandbox, even with that Run's identifier" (twice), "before it has compiled means it never starts" (twice), "silences events its sandbox had already posted" (once).
  - **The check on the cause.** The four tests stayed skipped, and plain `node` processes spinning in a loop stood in for the extra stuck Runs, from 14 s to 24 s. With four: 2 of 2 green. With eight, which with the 7 stuck renderers is more than the 11 cores: 2 of 2 green. Each run took about 20 s.
  - **So:** the suite fails with the four extra stuck Runs and passes without them, but the same or more load from other processes did not make it fail. The next entry has a mechanism that seemed to fit; the traced run after it did not show it.
  - **Limits.** The stand-ins are not Chromium processes, and macOS may schedule them differently. The first two un-skipped runs had uneven sampling, so the renderer counts come from the other two, sampled better; those runs, and the stand-in runs, added a JSON reporter to `pnpm test`.
- **Can a new sandbox land in a stuck one's process? Yes, when Chromium is at its renderer process limit (measured Dec 23 2026).** It then never starts, and its Run ends as if its own file were stuck. The traced suite run below failed without it.
  - **Method.** One stuck Run in the test browser (Chromium build 1260, headless), then a normal Run of JSU-1's reference solution in the same pad, at once after "stopped" or 12 s later. Five trials of each case, each in a fresh browser. The limit was forced with `--renderer-process-limit=1`; the switch is in this build. Chromium's own `navigation` trace gave the process each sandbox was put in.

    | Limit | Normal Run started | Stuck renderer | Normal sandbox's process | Normal Run |
    |---|---|---|---|---|
    | 1 | at once | alive | reused, the stuck one's (5 of 5) | no "loaded" and no results; "Stopped after 5 s: your file did not finish loading" (5 of 5) |
    | none | at once | alive | the spare, not the stuck one's (5 of 5) | 8 of 8 passed (5 of 5) |
    | 1 | 12 s later | gone | a new one (5 of 5) | 8 of 8 passed (5 of 5) |
    | none | 12 s later | gone | the spare (5 of 5) | 8 of 8 passed (5 of 5) |

  - One pilot trial each with the limit at 2 and at 3, started at once, failed like the limit of 1. The process was not read from the trace for those.
  - **Renderer counts from `ps`.** Limit 1, at once: 3 before, 3 after, and no new process during the Run. In the other cases one new process appeared. The counts alone don't prove sharing: Chromium keeps a spare renderer ready, so a sandbox can start in a process that was already there. The trace is the evidence.
- **Is that what breaks the suite? Not in the run that was traced (Dec 23 2026).** No sandbox in it shared a process.
  - **Method.** One full `pnpm test` with the four tests un-skipped (not committed), at Chromium's default process limit. A throwaway preload file, not in the repo, added Chromium's startup-trace flags when Playwright launched the browser, for the `navigation` category; the repo's config was not changed. Each sandbox was matched to its test by the test file in its parent page's URL and by time, and `ps` was sampled about every 0.5 s.
  - **Every sandbox had its own process.** 156 sandboxes, 156 processes: 132 made new, 24 the spare, none reused. Ten were stuck ones, all ten alive at once at the peak.
  - **The run failed: 1 test of 361, in 25.3 s.** That makes 5 of 5 un-skipped runs. The test was "labels the test the cutoff stopped "timed out" and the later ones "not run"" in `Pad.browser.test.tsx`, which had not failed before.
    - Its sandbox was put in a new process, which had held no other sandbox, stuck or not.
    - The test's own code is a stuck file, so that process did get stuck, but on its own Run.
  - **Sandboxes were slow to start in that stretch.** From being given a process to the sandbox document loading took a median of 0.04 s to 0.08 s between 8 s and 14 s into the run, and 0.24 s to 0.49 s between 16 s and 20 s, with 0.89 s the longest.
  - **Likely cause of this failure, an inference.** The test uses the pad tests' 500 ms cutoff. Its sandbox took 0.40 s to load its document, which left about 0.1 s to run the file and report the plan. If the cutoff came first, the rows never appear, and the test saw none.
  - **Limits.** One run with one failure. The ten earlier failures were not traced, so sharing is not ruled out for them. No skipped run was traced, so the slow starts have nothing to be compared with but the same run's earlier part.
- **Does the renderer exit once its loop ends by itself? No, it still stays for about 10 s, but idle (measured Dec 23 2026).** The experiment in the next entry went ahead after this.
  - **Method.** One Run in the pad in the test browser (Chromium build 1260, headless, Playwright's default flags), under the pad's own 5 s cutoff. The file looped at the top level for 6, 7 or 8 s, so its loop ended after the cutoff had removed the iframe. Two trials each, and one with an endless loop, each in a fresh browser. `ps` was sampled about every 0.1 s.

    | Loop | Ended after the stop, about | Renderer first seen idle | Renderer gone |
    |---|---|---|---|
    | 6 s | 0.6 s | 0.95 s, 0.94 s | 9.91 s, 9.89 s |
    | 7 s | 1.6 s | 1.98 s, 1.99 s | 9.89 s, 9.92 s |
    | 8 s | 2.6 s | 3.04 s, 3.05 s | 9.95 s, 9.92 s |
    | endless | never | never | 9.83 s |

  - The end of each loop is worked out from the click on Run, so it comes out a little early.
  - So the time the process stays does not depend on the loop. What a loop that ends does change is the CPU: the core is free as soon as the loop is over.
- **With loops that end, the suite passes with all four tests running: 5 of 5 (measured Dec 24 2026).**
  - **The change.** Every stuck-Run test but one loops until 1.5 s after its file loaded, at least 1 s past its cutoff of 300 or 500 ms. The clock is saved as the file loads, because a hidden test can run under the fake one. One runner test, "does not hold up the next Run", keeps a true `while (true) {}`.
  - **The tests still prove what they did.** With the old window-message runner put back, all four un-skipped tests failed on their assertions.
  - **Traced runs**, each a full `pnpm test`, traced as above. "Start" is the time from a sandbox being given a process to its document loading, for the sandboxes made from 15 s to 22 s into the run. The green runs end at about 19 s.

    | Run | Result | Time | Sandboxes | Median start | Longest start | Most renderers busy after 13 s |
    |---|---|---|---|---|---|---|
    | Parked branch (four skipped, endless loops) 1 | 357 passed | 19.1 s | 18 | 0.03 s | 0.13 s | 8 |
    | Parked branch 2 | 357 passed | 18.7 s | 13 | 0.02 s | 0.10 s | 8 |
    | Four un-skipped, endless loops (the run above) | 1 failed | 25.3 s | 15 | 0.33 s | 0.89 s | 10 |
    | Four un-skipped, loops that end 1 | 361 passed | 18.6 s | 21 | 0.02 s | 0.22 s | 7 |
    | Loops that end 2 | 361 passed | 18.5 s | 22 | 0.01 s | 0.11 s | 6 |
    | Loops that end 3 | 361 passed | 18.6 s | 22 | 0.01 s | 0.17 s | 8 |
    | Loops that end 4 | 361 passed | 18.6 s | 22 | 0.01 s | 0.11 s | 6 |
    | Loops that end 5 | 361 passed | 18.7 s | 23 | 0.02 s | 0.28 s | 6 |

  - No sandbox shared a process in any of these runs.
  - **What it says about the cause.** The same stuck Runs were made, and a renderer whose loop has ended still stays about 10 s, so it is stuck renderers that keep spinning, not leftover ones, that slow the starts and go with the failures. Load from other processes did not do it, as above.
  - **Two failures since, of a kind seen before this ticket.** Later on Dec 24 2026, 2 of 28 untraced full runs on this branch failed one test each, on a wait that ran out. Neither test makes a stuck Run.
    - `runner.stackFrames.browser.test.ts`: "of a load error are the lines in the user's file that threw". The code had changed only by a renamed test helper.
    - `JSU-1.browser.test.ts`: "all pass for the reference solution", in the pre-commit hook, on a change to docs only. It had received only "started".
    - Each is the first test of its file. Such tests timed out before this ticket too (ticket 18, and PR #17 after ticket 18's fix). The cause is not known.
    - `main`, run alternately with 15 of the 28, passed 15 of 15, as did the branch in those. That is too few to say whether the branch changes how often it happens.
  - **Limits.** One endless un-skipped run was traced, against five with loops that end. Untraced, all four endless un-skipped runs failed too.
- **Not checked.**
  - Whether slow starts explain each of the ten earlier failures, which were not traced. The runner's tests use longer cutoffs or none, but their waits give up after about a second.
  - Why stuck renderers slow sandbox starts, when as many or more busy stand-in processes did not make the suite fail.
  - What the limit is when none is set, and whether the pad in everyday use ever reaches it.
  - What ends the process after about 10 s, why removing the iframe doesn't, or any way to stop it sooner.
  - The old code in desktop Chrome, Chrome started by hand without Playwright, and pressing Run again before a stuck Run reaches the cutoff.
- **The four tests that were skipped.** Three runner tests (a log made just before the loop, and the two "a microtask that never ends" tests) and one pad test (a log made just before the file got stuck). Each was seen to fail on the old code on its assertion, and to pass on the new code when its own file ran.
