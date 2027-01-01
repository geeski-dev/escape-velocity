# Bug bash: first build phase

*Started Wed Dec 23 2026 by Claude (chat) at Grant's request. Moved from the private folder into the repo on Dec 29 2026, so a session anywhere can add to it. A copy sits in the Escape Velocity project's docs; this file is the one to edit. It holds no Ascension details.*

## When

After everything slated for the first build phase is merged: feature 1's tickets. As of Dec 26: merged are 11 to 19, 21 and 22. Ticket 21 merged on Dec 25 (PR #20), ticket 16 (Debug Run) on Dec 25 (PR #21) and ticket 22 on Dec 26 (PR #23). Ticket 20 is not built (Grant, Dec 26); its draft stays parked.

## How to run it (proposed)

1. Start from a fresh `main`. Use everyday Chrome with your usual tabs open, since one issue below depends on how many processes Chrome has.
2. Work down "Issue 1", then "Other things to check", then "Hand checks by feature". Finish with "Try it and decide".
3. Log each finding in the table at the bottom: what you did, what you saw, what you expected.
4. Each finding ends as a ticket, a line in the spec's "Known gaps", or "fine as is". So does each row of "Try it and decide".
5. An agent can run the scripted measurements. The by-eye checks are Grant's.
6. If `pnpm test` fails during the bash, save the whole output before re-running. One failure was lost on Dec 23 because it wasn't saved.

**Tools:** `scripts/measure/trace-tools/` holds the scripts that traced the suite, with a README. `node tracesuite.mjs <name>` runs one traced `pnpm test` (about 20 s, about 45 MB in `out/`). `node starts.mjs <name>` reports sandbox start times and busy processes. `node failing.mjs <name>` reports what happened around each failed test. `sample.mjs` samples processes without a trace.

---

## Issue 1: a stuck Run can make the next Run fail

**In one line:** after a Run that loops forever, Chromium can put the next Run's sandbox into the stuck one's process. That sandbox never starts, and the pad blames your code.

**And a second effect, found while chasing the first:** with many stuck Runs alive, new sandboxes start slowly, and `pnpm test` goes flaky. The two are probably separate. See "The traced suite run".

**Full record:** ticket 15's Notes, under "The stuck-sandbox leak". Everything here is taken from them.

### What you would see

1. Your code loops forever. The Run stops at the cutoff.
2. You fix it and press Run within about 10 seconds.
3. The pad shows "Stopped after 5 s: your file did not finish loading", with no results.
4. The code was fine. Waiting about 10 seconds and running again works.

This is a false message, which is the worst kind of defect for this tool.

### How to reproduce on demand

Launch Chromium with `--renderer-process-limit=1`. Make one stuck Run (an exported empty `debounce`, then `while (true) {}` at the top level). Right after "stopped", Run the reference solution. It reports nothing, 5 of 5.

### What is proven and what isn't

| Claim | Status |
|---|---|
| A stuck sandbox keeps one core busy for about 10 s after its Run stops, then its process exits by itself | Proven, in desktop Chrome and the test browser |
| At the renderer process limit, a new sandbox can land in a stuck one's process | Proven, by Chromium's own `navigation` trace |
| The pad then says the file did not finish loading | Proven |
| It clears once the stuck process has exited | Proven |
| A removed sandbox's process stays about 10 s whether or not it is stuck. A loop only decides whether it burns a core meanwhile | Proven (Dec 24). See "The experiment that fixed the suite". |
| Sharing a process is what breaks `pnpm test` with ticket 15's four tests | **No, not in the run that was traced.** 156 sandboxes went into 156 separate processes. See "The traced suite run". |
| Spinning stuck renderers slow new sandbox starts, and that is what fails the suite | Supported: with loops that end, 5 of 5 runs green and start times back to normal. Why spinning slows starts is unknown. |
| Everyday Chrome ever reaches the limit | Unknown. The traced run suggests the limit is not close: no sharing with ten stuck sandboxes alive and more than 120 renderers. |

### The numbers (all measured Dec 23 2026)

**The 10-second tail**

| Where | Result |
|---|---|
| Desktop Chrome 159.0.8154.113, headed | All 18 stuck renderers exited 9.8 s to 10.3 s after their own Run's stop. Each used 1.0 s of CPU per second until then (14.5 s to 15.0 s in all). |
| Test browser (Playwright's Chromium, build 1260, headless) | Gone 10.1 s to 10.2 s after the stop. |
| Normal Run | No renderer stays busy. The most any gained in 30 s was 0.3 s. |
| Three stuck Runs in a row | Each gets its own renderer. They overlap but don't pile up. Each was gone within about 11 s. |
| Reload or close the tab | Neither frees a core sooner. |
| Old code (before ticket 15) | Same in the test browser. Not checked in desktop Chrome. |

- **Launch flags make no difference.** Desktop Chrome was driven through Playwright with seven defaults left out: `--disable-hang-monitor`, `--disable-renderer-backgrounding`, `--disable-background-timer-throttling`, `--disable-backgrounding-occluded-windows`, `--disable-ipc-flooding-protection`, `--disable-back-forward-cache` and `--disable-field-trial-config`. The test browser gave the same 10 s with and without them.

**The process-limit trials** (test browser, five trials each, each in a fresh browser)

| Limit | Normal Run started | Its sandbox went into | Result |
|---|---|---|---|
| 1 | right after the stop | the stuck one's process, 5 of 5 | nothing reported, 5 of 5 |
| none | right after the stop | a spare process, 5 of 5 | 8 of 8 passed, 5 of 5 |
| 1 | 12 s later | a new process, 5 of 5 | 8 of 8 passed, 5 of 5 |
| none | 12 s later | a spare process, 5 of 5 | 8 of 8 passed, 5 of 5 |

- One pilot trial each with the limit at 2 and at 3 failed the same way. The process wasn't read from the trace for those.
- `ps` showed 3 renderers before and 3 after with the limit at 1. That alone isn't proof, because Chromium keeps a spare renderer ready. The trace is the evidence.

### Why the pad can't tell

- The page emits "started" when it makes the iframe.
- It sends the request only on the iframe's `load` event.
- The cutoff counts from "started".

So a sandbox that never came up looks the same as a file that never finished loading.

**Fixed by ticket 21 (Dec 25).** The sandbox now sends "started" itself, before any user code runs. The cutoff counts from then. A 10 s start limit ends a Run whose sandbox never comes up, and the pad says "The sandbox did not start. Press Run to try again." So at the process limit the pad no longer blames your file: it waits 10 s and tells the truth. What is left for ticket 20 is trying again by itself.

### What it does to the test suite

| | Four new tests un-skipped | Skipped |
|---|---|---|
| Full runs | 4 of 4 failed (3, 3, 2, 2 tests) | 8 of 8 green |
| Time | about 26 s (one at 27.1 s) | about 19 s |
| Stuck Runs in the suite | 12 | 8 |
| Most stuck renderers alive at once | 10 | 7 |
| Most renderers busy at once | 10 | 10 |

- The machine has 11 cores.
- **Which tests failed:** six different ones across those four runs, three in the pad and three in the runner. None was one of the four new tests. Every failure was a wait that ran out. They are named in ticket 15's Notes.
- **When:** where times were recorded (4 of 10 failures), each fell between about 15 s and 22 s into the run.
- **A hint that fits the mechanism:** in both runner failures that could be placed in time, the only event was "started", which the page emits itself.
- **A caution:** more than 120 renderers were alive in that stretch with the tests skipped too, and those runs pass. So the renderer count alone doesn't settle it.

### The traced suite run (Dec 23, late)

One full `pnpm test` with the four tests un-skipped, traced with Chromium's own trace flags through a throwaway preload file outside the repo. No config changed.

- **No sharing.** The run made 156 sandboxes in 156 separate processes, with none missed, even with ten stuck ones alive at once.
- **One failure in 361 tests:** the pad test "labels the test the cutoff stopped "timed out" and the later ones "not run"". It had not failed in earlier runs.
- **Its sandbox** got a new process of its own (pid 70414). No other sandbox was ever in it.
- **A likelier cause: slow starts.** That test allows 500 ms before the cutoff, and its sandbox took 400 ms just to load its document. The cutoff probably came before the file could report. This is an inference, not seen directly.
- **Start times across the run:** 0.04 s to 0.08 s early on, 0.24 s to 0.49 s between 16 s and 20 s when the stuck ones pile up, and 0.89 s at the slowest.
- **Limits:** one run, one failure. The ten earlier failures were not traced, so sharing isn't ruled out for them. No run with the four tests skipped was traced, so there is no baseline for start times in that stretch. Why starts slow down is unknown, since the stand-in processes did not break the suite.

**What this changes:** the false "did not finish loading" at the process limit is still real, but it now looks like a rare case, not the cause of the flaky suite. The suite's problem looks like timing: the cutoff counts from when the iframe is made, so a slow start eats into it.

### The experiment that fixed the suite (Dec 24)

**Step 1: does a process exit once its loop ends?** No. Under the pad's 5 s cutoff:

| Loop length | Loop ended after the stop | CPU idle | Renderer gone |
|---|---|---|---|
| 6 s | about 0.6 s | 0.9 s | 9.9 s |
| 7 s | about 1.6 s | 2.0 s | 9.9 s |
| 8 s | about 2.6 s | 3.0 s | 9.9 s |
| endless | never | never | 9.8 s |

So Chromium holds every removed sandbox's process for about 10 s. The leftover is idle once its loop ends.

**Step 2: stuck-Run tests changed to loops that end by themselves just after their cutoff.**

| | Result | Sandbox start time between 15 s and 22 s (median) | Longest |
|---|---|---|---|
| Parked branch (endless loops, four tests skipped), 2 runs | 2 green | 0.02 s to 0.03 s | 0.13 s |
| Un-skipped, endless loops | failed | 0.33 s | 0.89 s |
| Un-skipped, loops that end, 5 runs | 5 green, 361 of 361 | 0.01 s to 0.02 s | 0.28 s |

- Each of the five runs took about 18.6 s.
- The tests still prove what they did: with the old window-message code put back, all four new tests fail.
- One endless loop is left, in "does not hold up the next Run". It uses the full 5 s cutoff, so an ending loop would have to run even longer.
- Loops inside `debounce` save the real clock when the file loads, because the hidden tests run on a fake clock.

**What this means for the pad:** a Run started while earlier stuck Runs are still spinning starts more slowly. With ten spinning that was a third of a second at the median. With one or two, as in real use, it has not been measured.

### Ruled out

- **Process sharing, as the cause of the one traced failure.** See above.
- **Busy cores.** With the four tests skipped, plain spinning `node` processes stood in for the extra stuck Runs from 14 s to 24 s. Four stand-ins: 2 of 2 green. Eight stand-ins, which with the 7 stuck renderers is more than 11 cores: 2 of 2 green. Limit: they aren't Chromium processes, and macOS may schedule them differently.
- **A launch flag.** See above.
- **The port.** The old code leaves the same 10-second tail.

### Not known yet

- Why spinning stuck renderers slow a new sandbox's start, when spinning `node` processes did not fail the suite.
- How much one or two spinning sandboxes slow the next Run in the real pad.
- Whether the ten untraced failures were slow starts too.
- The renderer process limit when no switch is set, and whether everyday Chrome reaches it.
- What ends the process after about 10 s, and why removing the iframe doesn't.
- Whether putting a new iframe into a stuck process keeps that process alive. If it does, a simple retry loop would make things worse.
- Pressing Run again before a stuck Run reaches the cutoff.
- A file stuck in a loop of promises, and a `debugger;` pause.
- Chrome started by hand, without Playwright.
- Ticket 16's Debug Run and Stop button, which will end stuck Runs too.

### Four earlier claims that were wrong or didn't hold

| Claim | Who | Why it was wrong |
|---|---|---|
| "A sandbox landing in a stuck one's process is what fails the suite" (a guess, labelled as one) | Claude Code | The traced run had no sharing at all. |
| "The core stays busy until the browser closes" | Claude Code | It had only watched for 8 s. The process exits at about 10 s. |
| "Busy cores cause the suite's failures" | Claude Code | Eight stand-in processes didn't make the suite fail. |
| "This probably explains the earlier flaky runs" (ticket 18's flake, ticket 14's one failure) | Claude (chat) | It rested on the busy-cores idea. Those flakes are still unexplained. |

### State of the work

- **Ticket 15 is merged (Dec 24, PR #18).** The four tests run again and all 361 tests pass.
- **The four tests that were skipped overnight**, in case they flake again:
  - `runner.browser.test.ts`: "still reports a log made just before the loop", "does not take "loaded" with it", "does not take a "load error" with it".
  - `Pad.browser.test.tsx`: "still shows a log made just before the file got stuck".
- **Grant's DevTools check passed (Dec 24):** logs made before a `debugger;` pause that outlasts the cutoff now reach the pad's console.
- **Found in 15's review: user code can take the port.** While the file loads, `window.event` still holds the page's request, with the port and the Run identifier. A file can forge events (it could before the port too) or close the port and silence its own Run (new). Accepted as tampering with your own Run; it belongs with open decision O11 on forgeable passes. A possible fix is to evaluate the user's script in a later task, so `window.event` no longer holds the request.
- **Ticket 21 is merged (Dec 25, PR #20).** It took over the core of ticket 20: the sandbox's own sign of life, the cutoff counted from it, and a true message when a sandbox never starts. 419 tests.
- **Ticket 20 was rewritten (Dec 25):** `.scratch/pad-run-ts/issues/20-draft-a-run-whose-sandbox-did-not-start-tries-again.md`, now "A Run whose sandbox did not start tries again by itself". Only the wait and the retry are left. Urgency is low: the process-limit case looks rare, and the message is now true. **Decided at the bash (Grant, Dec 26): not built.** The draft stays parked. Revisit if "The sandbox did not start" is ever seen in real use.
- **Since ticket 21:** right after an infinite loop, a Run can take 10 seconds and then say the sandbox did not start. Press Run again. Ticket 20 would make the pad try again by itself.

### What to drill into at the bash

| # | Check | Pass looks like |
|---|---|---|
| 1 | Everyday Chrome, usual tabs open. Loop forever, then Run good code right after "stopped". Ten times. Note the tab count. | The good Run always reports. With ticket 20 in, a wait shows as a wait. |
| 2 | Same with `--renderer-process-limit=1`. | With ticket 21: "The sandbox did not start" after 10 s, never "did not finish loading". With ticket 20: 8 of 8 passed, 5 of 5. |
| 3 | Find the default process limit and how near normal use gets. | A number, written here. |
| 4 | Press Run again before a stuck Run reaches the cutoff. | The second Run reports. |
| 5 | A loop of promises, and a `debugger;` pause past the cutoff. | Logs made before it reach the console. The next Run reports. |
| 6 | Debug Run, then Stop, then a normal Run (after ticket 16). | The normal Run reports. |
| 7 | `pnpm test` ten times in a row. | Ten green. Any failure: save the full output. |
| 8 | Watch Activity Monitor through a few stuck Runs. | Each core frees about 10 s after its Run stops. |
| 9 | Time a sandbox's start right after several stuck Runs, against a quiet pad. | A number for each, written here. If the gap is large, a Run's cutoff should count from when its sandbox is alive. |

---

## Other things to check

Collected from this phase's reviews and hand checks.

| Area | Check | From |
|---|---|---|
| Layout | 1,000 px and 1,182 px with the tab sidebar, and past 1,200 px: the same layout with a narrower side panel under 1,200 px, no sideways scroll, code intact. | Tickets 19 and 25 |
| Layout | Is the bare ">" strip of a collapsed side panel clear? Console's label counts errors only. Collapsed state is lost on reload, until ticket 41. | Ticket 19, left as built; ticket 25 kept all three |
| Draft | Type, reload: code is back. Reset, Cmd+Z: code is back, and still there after a reload. | Ticket 12 |
| Draft | Storage full: the notice shows. Known gap: a reload then opens an older draft with no notice. | Ticket 12 |
| Shortcut | Cmd+Enter does nothing while the Reset dialog is open. | Ticket 12 |
| Console | A nested object, a Map and a seven-item array print as Node prints them. A 2,000-log loop stops at 999 with one notice. | Ticket 13 |
| Console | `console.log({ err: new Error('x') })` shows no stack lines. Known gaps: a `console.count` loop isn't capped, and the cut can split an emoji. | Ticket 13 |
| Frames | A throw in your file, a timer throw and a logged Error each show `solution.ts:line:col`. A failed assertion shows none. | Ticket 14 |
| Frames | Recursion 15 deep shows 10 lines, nine the same, and loses the call that started it. | Ticket 14, noted for later |
| DevTools | Error links such as `pad-run.js:47:17` open a script that holds the hidden test. Don't click them until ticket 16 settles it. | Ticket 14 |
| Failure messages | A thrown `2 ** 3 ** 4`, or a message with backticks, shows as written. The test's own wording is styled. | Ticket 11 |
| Failure messages | The empty starter gives "TypeError: bridge.report is not a function". `bridge` is the hidden test's own name. | Content rule C8 |
| Missing export | With the function commented out, the wording is true and has no backticks. | Ticket 17 |
| Test detail | chai prints zero as `+0`. | Known gap |
| Messages | A log made just before an infinite loop reaches the console. | Ticket 15 |
| Suite | `pnpm test` was flaky under load: on Dec 24, 20 of 60 plain runs failed, each a Run that heard nothing from its sandbox before a 1-second wait or a short cutoff ran out. Ticket 21 fixed it (merged Dec 25, PR #20). On the merged code (`18e41e3`): 20 of 20 plain runs, 19.4 to 20.0 s each, and 3 of 3 with a 1.5 s late start. Before the PR review's fixes: 60 of 60 plain runs, 10 of 10 with eight spinning processes, 3 of 3 with a 1.5 s late start, and 10 of 10 more plain runs that ran slow (22 to 24 s) for a reason nobody measured. What made the machine slow on Dec 24, when failures went from about 1 in 14 to 1 in 3, was never measured. Memory is a candidate: on Dec 25 the Mac had 13 GB compressed and swap in use. At the bash, run the suite 20 times with the machine really busy, and note CPU, GPU and memory pressure. Any failure: save the whole output. | Ticket 21 |
| Crash | A badly formed event, forged by the file being run, makes the page's handler throw and can blank the whole pad. A reload brings the draft back. Decide whether the pad needs an error screen with a reload button. | Ticket 15, in the spec's Known gaps |
| Debug Run | After Stop before the plan, Test output is blank and its tab has no label, while an ordinary Run cut off at the same point shows a "Tests did not run" line. Decide whether the blank reads as broken. | Ticket 16 |
| Menus and URLs | The main menu and both lists: the arrow keys, Enter, Escape, hover, and a click on blank space (the arrow stays, Enter opens its option, Up and Down carry on from there). The back links on the lists and in the pad. Open `/orbit/JSU-1` directly, then reload on it. An unknown URL shows the not-found screen. Your old JSU-1 draft still opens. The look of the menu at full width and at 1,182 px. | Ticket 23, hand check deferred on Dec 26 |

## Hand checks by feature

One table per feature. When a ticket with a hand check is built, the check is added here and the ticket closes without it. Grant runs a bug bash every one or two features. A check that fails becomes a ticket; the result goes in "Findings".

### pad-run-ts (feature 1)

Its checks are the table under "Other things to check" above.

### pad-react-preview (feature 2)

| Area | Check | From |
|---|---|---|
| Test sandbox | It is now drawn over the whole window, invisible, so nothing should look or feel different. At full width and at 1,182 px: press Run, then click and type in the editor straight away. Press Tab through the pad during a Run: focus never disappears. Clicks land where aimed in the problem text and in every panel. Text in the problem panel selects normally. | Ticket 24, hand check deferred on Dec 26 |
| Test sandbox | A sliver of it is now drawn: a line 1 px high along the window's top edge, at 1% opacity. During a Debug Run whose test shows a large, bright, moving box, look along the top edge and everywhere else, over a dark part of the pad and a light part, such as a line of light text. Nothing should show, flicker or change colour. | Ticket 49 |
| Focus | Does a real click on Run give the test sandbox a trusted focus event? Run `node scripts/measure/trace-tools/flake-900x600/scripts/focus-wait.mjs <built pad>` (the pad built with JSU-1 running `drawnProblem`, as `patchpad.py` does). A Chrome window opens; click Run three times with the mouse. It prints each click and the focus test's result. A script can't make this click: macOS blocks posted mouse events without Accessibility access, and with CDP's click the event didn't come (Dec 28; why is a guess). | Ticket 49. Passed Dec 28 2026 (the human): 3 of 3 Runs, trusted clicks, Chrome in front, all five hidden tests passed. Run it again after a Chrome upgrade, or before tickets 34 and 43 to 45. |
| Draft | Copy your JSU-1 code somewhere first. Run `pnpm dev` and open JSU-1 in the browser that holds your real draft: your code is there, not the starter. Reload: it is still there. Opening it moves the draft to a new storage key, so an older build would show the starter afterwards. | Ticket 29 |
| Made-up route | **Production build:** run `pnpm build`, then `pnpm preview`, and open the address it prints with `/made-up` at the end: the not-found screen. The same for `/made-up/MADE-UP-TYPES-1`. The main menu offers Orbit and Ascension only. **Dev:** under `pnpm dev`, `/made-up` lists the made-up problems. Enter on MADE-UP-TYPES-1 opens it in the pad, and Run reports three hidden tests, all failing on the starter, then three type rows. | Tickets 28 and 30 |
| React in the test sandbox | Run `pnpm dev`, open `/made-up/MADE-UP-REACT-1` and press Run: five hidden tests, all failing on the starter, and nothing in Console. Nothing the tests render shows on the page. | Ticket 34 |
| Focus after a Run | Run `pnpm dev` and open `/made-up/MADE-UP-REACT-1`. Click in the editor and press Cmd+Enter. When the status says "Tests finished", type: it goes into the editor, where the cursor was. Click Run, wait for "Tests finished", and press Space: it starts another Run, because the button has focus again. Click Debug, wait for the results, click in the editor and type: every key arrives. Press Stop and type again: still in the editor. Then the case no test covers: press Debug with DevTools open and focused, on a component with `setInterval(() => window.focus(), 1000)`, and click back into the editor once the results are in. Typing works. | Ticket 43 |
| Layout | Run `pnpm dev`, open JSU-1 and make the window 1,182 px wide. The problem is at the left, the editor beside it, and Console and Test output are tabs in one panel along the bottom. Press Run: Test output opens and its tab counts what passed. Break the code and press Run: Console opens and its tab says "1 error". Collapse the side panel, then the bottom panel, and do both Runs again: neither panel opens, and both tabs' labels still change. Nothing scrolls sideways, and your code is still there. Is the bottom panel's height (30%) right? | Ticket 25 |
| Files | Run `pnpm dev` and open `/made-up/MADE-UP-TYPES-1`. The editor has two tabs, `solution.ts` and `words.ts`, and the side panel's Files tab lists both. Type in each file and reload: both edits are there. Press Reset to starter and confirm: both files are back to their starters. Press Cmd+Z, then click the other tab and press Cmd+Z: each brings back its own file. Add `export` in front of a new constant in `words.ts` and import it in `solution.ts`: no red underline. | Ticket 32 |
| Type rows | Run `pnpm dev` and open `/made-up/MADE-UP-TYPES-2`. Press Run on the starter: the test's result comes first, then the type rows, and the summary ends at "2 of 5 passed". Until the type rows come, the summary, the tab and the status each say that types are being checked. The first check after a page load is the slowest, and the next Run's rows come almost at once. Open `/made-up/MADE-UP-TYPES-1` and press Run on the starter: "Types check" fails and lists one error in each file, and the editor underlines the same two places. Open JSU-1 and press Run: no type rows. | Ticket 30 |
| React types in the editor | Run `pnpm dev` and open `/made-up/MADE-UP-REACT-1`. Click through its three tabs: no red underline in any. In `App.tsx`, add `style={{ position: 'sideways' }}` to `<main>`: a red underline on `position`. Change it to `'sticky'`: the underline goes. Hover `useState` after typing `import { useState } from 'react'`: its type shows. Then go back to the list and open `/made-up/MADE-UP-TYPES-1` without reloading the page, and type the same import: `'react'` is underlined there. | Ticket 35 |

## Try it and decide

How the app feels to use, and choices better made by trying the app than by reading about it. Nothing here is broken. An agent that makes a small choice about what the user sees builds the option it recommends and adds a row. Grant tries it and decides; a change becomes a ticket, and the row goes once it is settled. Rows with no ticket are welcome: anything that felt slow, odd or in the way.

| Area | Try | Decide | From |
|---|---|---|---|
| Collapsed bottom panel | Run `pnpm dev` and open JSU-1. Collapse the bottom panel, then press Console and Test output. | Should pressing a tab open the panel? Built: it picks the tab, and only the arrow opens the panel. The other way: pressing a tab opens it too. | Ticket 25 |
| Clicking a file | Run `pnpm dev` and open `/made-up/MADE-UP-TYPES-1`. Click an editor tab, then a file in the Files tab, and type each time. | Should a click put the cursor in the file at once? Built: yes, so typing and Cmd+Z go to that file. With the arrow keys the focus stays on the tabs. The other way: a click only shows the file, and a second click in the code is needed to type. | Ticket 32 |
| Reset's question | On the same problem, press Reset to starter and read the question. | Is the wording right for several files? Built: "The starter replaces your code in every file. Cmd+Z in a file's tab brings that file back." A problem with one file keeps its old wording. | Ticket 32 |
| Type rows when the tests could not run | Run `pnpm dev` and open `/made-up/MADE-UP-TYPES-2`. Add `throw new Error('stop')` under the interface and press Run. | Should the type rows show when the file throws while loading? Built: no, only "Tests did not run" and why. The other way: show the type rows under that line, since the types were checked all the same. | Ticket 30 |
| While the types are checked | On the same problem, without the throw, reload the page and press Run. | Is one row, "Types check" with "checking…", enough until the type rows come? Built: yes, and the rest appear with their results. The other way: show every type row's name at once, each with "checking…". | Ticket 30 |

---

## Findings

| # | Date | What I did | What I saw | What I expected | Ends as |
|---|---|---|---|---|---|
| 2 | Dec 26 | `--renderer-process-limit=1`, test browser, five trials: a stuck Run, then the reference solution right after the stop. Then pressed Run once more, as the message says. | **As expected, 5 of 5.** "The sandbox did not start. Press Run to try again." came 10.05 to 10.17 s after the click (measured). No message blamed the file. By the trace, the good Run's sandbox went into the stuck one's process each time. The second press gave 8 of 8 passed in 0.11 to 0.13 s, 5 of 5. | "The sandbox did not start" after 10 s, never a message that blames the file. | Fine as is. |
| 3 | Dec 26 | **The limit:** opened tabs with no limit switch, counting renderers with `ps`. Repeated with Chromium's `RemoveRendererProcessLimit` feature turned off. Read Chromium's source for the reason. **Everyday use:** counted the everyday Chrome's renderers every 30 s for 73 minutes. | **No limit found by default (measured):** no sharing up to 182 renderers, in desktop Chrome 159 and in the test browser (90 tabs, one sandbox each). Plain tabs can't show the limit: they never shared, even with the feature off. **With the feature off, the limit is 82 (measured, both browsers):** from the 82nd renderer on, new sandboxes shared. **Read from the source, not run:** the cap is half the RAM / 85 MB, at most 82 on macOS, and the feature that lifts it is on by default in 159. **Everyday Chrome (measured):** 14 to 24 renderers, median 21. Tabs were not counted. **Not checked:** whether Google has changed that feature's setting in the everyday Chrome. The tests used fresh profiles, headless. **Inference:** everyday Chrome would not hit check 2's case, since it needs the switch, or the feature off and 82 renderers. | A number, and how near normal use gets. | A line in the spec's Known gaps. Wording is in `build-notes.md`, Housekeeping. |
| 6 | Dec 25 | By hand (Grant), in ticket 16's hand check, not re-run on Dec 26: a Debug Run of `while (true) {}`, Stop, then a normal Run. | **Passed.** The normal Run reported. | The normal Run reports. | Fine as is. |
| 7 | Dec 26 | `pnpm test` ten times in a row on a quiet machine, `main` at `9e28d95`. | **10 of 10 green**, 467 tests each, 21.3 to 24.5 s (measured). | Ten green. | Fine as is. |
| 9 | Dec 26 | Timed a sandbox's start in the pad, from adding the iframe to hearing its "started". Test browser, headless, five trials each. | Medians (measured): **quiet 19 ms** (18 to 23). After 1 stuck Run 18 ms (18 to 21), 1 still spinning. After 3 in a row 20 ms (19 to 22), 2 still spinning. **After 8 pressed 1 s apart 31 ms** (28 to 35), 5 still spinning. The good Run passed 8 of 8 all 20 times. Not measured in desktop Chrome. | A number for each. No large gap. | Fine as is. |
| Suite | Dec 26 | `pnpm test` 20 times under load: 11 spinning processes on 11 cores, plus nine 1 GB memory hogs, dropped one by one to keep 4 GB free. | **20 of 20 green**, 467 tests each, 31.1 to 32.9 s (measured). CPU: 0% idle throughout (median). GPU: 0 to 5%. Memory pressure: normal in every sample, swap flat at about 3.9 GB. **This was a CPU test, not a memory one:** the suite itself takes about 10 GB of free memory at its peak, so all nine hogs were gone 42 s in, during run 1. | 20 green with the machine really busy. | Fine as is. |
| Suite, pilot | Dec 26 | One `pnpm test` with 11 spinning processes and 16 GB of hogs, before the 4 GB rule. | **3 of 467 failed**, 53.1 s (measured). All three were waits that ran out: the smoke test in `Pad.draft`, the requests test in `Pad.requests`, and "ends its Run as "did not start"" in `runner.sandboxStart`. In the first, the Run button took 13.9 s to become ready. Memory pressure reached "warning", and swap went from 0 to 4.7 GB. The hogs' memory was freed before the run ended, and why is unknown. **Guess:** memory pressure is what breaks the suite, since CPU load alone passed 20 of 20. It is one run, so not proven. Output: `bug-bash-out/busy-pilot/`. | Green. | A line in the spec's Known gaps, and a working rule. Both are in `build-notes.md`, Housekeeping. |

Scripts and raw output for the Dec 26 rows: `docs/private/bug-bash-out/` (git-ignored: about 50 MB of regenerable output, kept on Grant's Mac).

**Still open, for Grant to do by hand after ticket 23:** checks 1, 4, 5 and 8, and the "Other things to check" table (its Suite row is done, above).
