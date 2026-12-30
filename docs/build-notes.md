# Build notes: things to fold into the plans

*Started Wed Dec 23 2026. Moved out of the private folder on Dec 29 2026. The personal parts (the schedule, sprint content, stretch-day items and notes about private files) stayed in `docs/build-notes.md`. Safe for Grant to read: no Ascension titles or details. **Grant: don't open the drill ladder this file mentions.** It lists the Ascension sets and stays private.*

**How to use it:** each note says where it goes. When that plan is written or edited, fold the note in and move it to "Folded in" at the bottom. Read this file before every `/grill-me` and before building the content skill.

---

## Placement decisions (Dec 25)

- **The content skill is its own track,** started now alongside feature 2. It is not part of any feature.
- **Tickets 22 and 23 go in before the first content pilot,** because the pilot needs the fields and a way to open its problems. 22: the manifest gains its content fields. 23: a main menu, a list per pool, and a route per problem (blocked by 22). Both are in `.scratch/pad-run-ts/issues/`, triaged Dec 25 and `ready-for-agent`.
- **Editor tabs for worked examples wait for a later sprint (Grant).** Stand-in: each worked example is its own bank entry whose starter is the solved file, one entry per approach. This changes "Worked examples" below, which said the pad needs tabs before session 1.
- **An Ascension set's real title is revealed after the set is submitted** (Grant likes this). Settle it in the feature 5 grill.
- **One codename per Ascension set, with its parts labelled A to E** (proposed by Claude, not decided). Ticket 22 stores a codename per problem (Grant, Dec 25), which works either way; the set question waits for the feature 5 grill.
- **How an answer is checked is built in feature 8, with the two Ascension-only kinds in feature 5** (agreed by Grant, Dec 25).
- **History, stats and the grind dashboard go with `attempt-log`** (Grant's idea, agreed Dec 25).
- **Star Charts is not in `docs/product.md` or `GLOSSARY.md`.** Record it in the feature 8 grill.

## Ticket 17 answers (all settled Dec 23; write into the ticket once ticket 11 is merged, then mark it `ready-for-agent`)

1. **Finding a missing export:** compare the file's real export list with what the hidden test imports. Confirm how esbuild exposes it.
2. **`module.exports` (Dec 23):** it does not count as an export, and neither does `export = { ... }`. Only a real `export` does. The user gets the normal missing-export error.
3. **URL imports (Dec 23):** name the service, not the whole URL. Proposed text: "This problem can't import from `esm.sh`." This changes the ticket's acceptance criterion, which says the text names the whole URL.
4. **Missing default export (Dec 23):** "Your file has no default export."

**Starter convention (Grant, Dec 23):** every starter has the function skeleton already written and exported, as JSU-1's does. Add a short comment above it, for example `// Keep this name and the export: the tests use them.` Add it to JSU-1 and to the content skill's templates.

## Content skill (`/add-problem`)

| # | Note |
|---|---|
| C1 | Work in batches: one run and one PR per batch, one commit per problem inside it. |
| C2 | A fresh subagent per problem. A problem that fails its checks is left out and listed (Orbit by name, Ascension by a neutral ID); the rest still ship. |
| C3 | A batch holds only what the pad can run at that point. |
| C4 | Content checks probably need their own command. Many problems with several wrong solutions each will likely pass the 30-second limit on `pnpm test`. |
| C5 | Add the pool and building-block fields to the manifest first (`docs/product.md`, "Question bank"). Settle O16 at the same time. |
| C6 | Summaries, commits and PRs give names, counts and check results only. For Ascension, leave out the names too. |
| C7 | **Every `expect` in a hidden test carries a message, and no `expect.fail`.** A reviewer check enforces it. Why: the pad styles a failure message only when it is the test's own noted wording (ticket 11). A message given to `expect.fail` is never noted, so its backticks would show raw. An `expect` with no message shows chai's raw text, which is a poor clue. |
| C8 | **A hidden test's own variable names can show in a failure.** JSU-1's tests 3 and 4 fail on the empty starter with "TypeError: bridge.report is not a function", and `bridge` is a name only the hidden test knows (seen in the ticket 13 demo, Dec 23). Either check the shape first with a message of the test's own, or pick names that make sense to the solver. |
| C9 | **A hidden test imports `./solution` by name or by default, never with `import * as`.** A reviewer check enforces it. Why (ticket 17, Dec 24): the missing-export rule follows only the simple reads of a namespace, and a local variable with the namespace's name makes it report a missing export that isn't missing. |
| C10 | **No decorators in a hidden test, and none expected in a solution.** Chromium can't read a decorator and the Run's bundle isn't lowered, so the file fails at load with "SyntaxError: Invalid or unexpected token" (ticket 17, Dec 24). Lowering the bundle to ES2022 fixes it and was tried, but it would lower the user's code on every Run. Revisit only if a problem needs decorators. |

### Quality bar (Grant, Dec 23): read this before building the skill

**Why:** agents have built problem sets for Grant before, and the result was awful. Problems took about 3x as long as planned, the instructions were terrible, and they didn't follow an interview format. The skill has to be proven good before it builds in bulk.

**Rule: no bulk run until Grant has done pilot problems and approved the result.**

| Past failure | Proposed guard |
|---|---|
| Took 3x as long | **The ladder's time slot is fixed, and the problem is cut to fit it.** Grant's pilot times set hard size limits for each kind: number of Core requirements, length of the reference solution, length of the prompt. Never stretch the box to match a slow problem |
| Terrible instructions | **Cold solver check:** a fresh agent sees only what Grant would see, solves it, and lists every point it had to guess. Any guess that affects the result sends the problem back. Strong models fill gaps without noticing, so a reviewer also checks that the prompt states every behaviour the hidden tests check |
| Not an interview format | One fixed template per kind (DSA, data model, practical), based on real interview prompts. A reviewer compares each problem with the template and a known-good example. **Grant's good examples are needed before the pilot starts** |
| Found out too late | Build in stages, below |

**Stages (proposed)**
1. `/grill-me` on the skill itself, before any of it is written.
2. **Pilot:** one problem of each kind the pad can run. Grant does them for real, timed. Pilots are extra problems that are not in the ladder, so no sprint problem is used up.
3. Grant rates each one: actual time against the box, were the instructions clear, did it feel like an interview.
4. Fix the **skill**, not just the problem. Repeat the pilot with new problems until Grant approves.
5. Build session 1. Grant's check is doing it live, on its day.
6. Only then run bigger batches. Each new kind of problem gets its own pilot.

- **Stop rule (proposed):** if a pilot has unclear instructions or runs well past its slot, fix the skill or lower the size limit, then pilot again. The grill sets the number.
- **Ascension problems can't be piloted by Grant,** because they are used once. Two kinds have no Orbit match: planted-bug apps and full 45-minute practicals. Pilot one throwaway of each, never used in a set.
- **Open:** Ascension Windows follow `docs/product.md` (1.5 x an experienced candidate's Target). Decide whether pilot times change that.
- **Agents are fast solvers, so their time says nothing about Grant's.**
- **To collect for the grill:** examples of the bad problems, and one or two prompts Grant thinks are good.

### Worked examples (Grant, Dec 23)

- Worked examples are **runnable solved files**, written by the content skill.
- **One tab per approach.** The agent works out which approaches are worth showing, for example O(n^2), O(n log n) and O(n), and writes each as its own solved file. Some problems have only one.
- Each tab opens in the editor so Grant can run it and change it.
- **Layout inspiration, AlgoExpert (screenshots seen Dec 23).** Not a copy; code and wording are our own.
  - The problem panel has tabs: Prompt and Solutions.
  - Solutions has one button per approach. Ours are labelled with the approach and its complexity, not "Solution 1".
  - Clicking one opens it in the editor as its own tab, next to Grant's code and never over it.
- On a rep, solutions are not locked. They follow the help rule in "Hints, nudges and help used" (confirmed Dec 23). Proposed: opening one before submitting asks for a confirm click. On a worked example they are open from the start.
- Not placed yet: the pad has one file and no tabs today. It needs tabs before session 1. `multi-file` in feature 3 is the closest planned work.

## Hints, nudges and help used (Grant, Dec 23)

| | Hint | Nudge |
|---|---|---|
| What | Prewritten and static, about the problem | An AI model reads Grant's code and points toward what is missing |
| Written by | The content skill | The model, on request |
| UI | Accordion list in the problem panel, closed by default | A button |
| Guardrails | Never code | Never code, no spoilers |
| Needs | Nothing new | Local server and API key |

- **The help rule (confirmed Dec 23):** in Orbit, all help is free. Anything opened **before** submitting is recorded and shows in the submission report, for example "2 hints, 1 nudge". Anything opened **after** submitting is not recorded. This covers hints, nudges, solutions and, later, unblurred tests.
- **All help is locked in Ascension until the trial is submitted,** solutions included. Hints are locked by an existing product rule; solutions and nudges follow it.
- **Write hints from the first pilot on,** so problems don't need a second pass later. The manifest needs a hints field.
- **The hint accordion needs no AI,** so it can come well before v3. Nudges need the server.
- **The report needs a Submit step and saved attempts.** The pad has neither today; `attempt-log` (6) is the natural home. Until then, note help used in the log by hand.
- **Opening solutions before submitting changes confirmed rules:** O13 (Grant never reads a reference solution before solving), the glossary ("Never shown in the pad") and the v3 optimal solution. Update all three.
- **Fold into `docs/product.md` and `GLOSSARY.md`:** the "Hint ladder" (v3) uses "nudge" as the first step of an AI hint. This split replaces it.

**What a nudge does (confirmed Dec 23)**
- It works out what Grant is missing **conceptually**, then points vaguely toward the right line of thinking.
- It never gives the answer or names the fix. This drops the old ladder's last step, "points at the specific bug".
- Prefer a way to find out over a statement. Examples: "console.log that value before the loop", "look at the payload in the Network tab", "what happens when the array is empty?"
- Only suggest tools that work in the pad. The Network tab shows a request only if the mock API makes real ones, which is one more point for the real-server side of O2.

**For the grill**
- If Grant submits, reads the solution, then tries the same problem again, should the new attempt say the solution was already seen? Proposed: yes, as a note on the attempt, not as help used.
- What does the model see: the prompt, the code, test names and results? Leaving out the reference solution and hidden tests lowers the spoiler risk.
- Is "optimal time and space complexity" its own accordion row, counted as a hint?

**Later**
- **Separate nudge styles for Orbit and Ascension.** Orbit's is friendlier. This changes the product rule that hints are locked in Ascension, so decide then whether a nudge affects pass/fail or the cold score. Until then, Ascension has no nudges.
- Toggles in the main menu to turn hints and nudges off.
- Orbit only: tests are blurred instead of hidden, and unblurring is recorded like a hint. This changes confirmed decision O6 ("Never the test source"). Showing each case's input and expected output, not the test code, may be enough.

## Pad layout (Grant, Dec 23)

*The rename, the narrow layout and the collapse buttons were built as ticket 19 (see "Folded in"). What is left:*

**Drag to resize (Grant: eventually)**
- Drag the edges between panels: columns left and right, rows up and down.
- Proposed details for the ticket: minimum sizes so no panel can be dragged shut, sizes remembered across reloads, double-click a divider to reset, and Monaco told to re-measure when its box changes.
- Decide in the ticket: hand-built or a library such as `react-resizable-panels`. A library is a new package.
- Not needed for the baseline. It fits with the editor tabs work ("Worked examples" above), since both change how the pad's boxes are arranged.

**Left as built in ticket 19, to revisit only if they annoy in use**
- Collapsed state is lost on reload, and a Run never expands a collapsed panel.
- A collapsed Console shows a count of errors only. Plain logs give no sign they arrived.
- A collapsed Problem panel is a bare strip with an arrow and no label.
- Console and Test output each get 20% of the stack's height in the narrow layout.

## Feature 2, `pad-react-preview`

| # | Note |
|---|---|
| F2-1 | **The 5-second cutoff would kill the live preview.** Today every sandbox is removed at 5 s. A preview has to stay usable while Grant clicks around, and a stuck one still has to be stoppable. Ticket 16's no-cutoff Run may be reusable. |
| F2-2 | Ticket 17 lands before the first problem. |
| F2-3 | Session 5 is about focus and keyboard handling, so the iframe focus issue in "Known issues the spike found" must be solved here. |
| F2-4 | Session 10 uses an `IntersectionObserver`. Decide how hidden tests trigger it. |
| F2-5 | **The missing-export rule builds the user's file a second time, alone, to read its exports (ticket 17).** With no packages today that is cheap. Once a problem provides packages such as React, that build needs them too and would bundle them twice per Run. Decide in the grill: mark packages as external in that build, or measure the cost. |
| F2-6 | **The missing-export rule reads the hidden test's imports with acorn, after esbuild strips its TypeScript (ticket 17).** acorn can't read JSX, and feature 2's hidden tests will be TSX. Make sure that transform turns JSX into plain calls first, and add a TSX hidden test to the rule's tests. PR #19's review found the same weakness with decorators. |
| F2-7 | **Run `/red-team` on the feature 2 spec once more before ticket 34 starts (Grant, Dec 26, after PR #27's review).** The change to start the Preview after the tests added requirements the first pass never saw: the wait for an unhandled rejection before "tests done" (ticket 43), when Reload shows, ticket 40's Reload test, user story 92 and the "Tests finished" status. Ticket 34's Notes say the same. |

### Opening a problem (Grant, Dec 23)

- **The session browser waits for v2**, unless it blocks something crucial.
- Some way to open a second problem is needed as soon as feature 2 adds one, because the pad always opens JSU-1. Smallest fix: the problem ID in the URL, with JSU-1 as the default.
- Ascension IDs must not hint at the problem.

### Grill (Grant, Dec 26)

*The `/grill-me` record for `/to-spec`. F2-1 to F2-6 are answered here; fold them in when the spec is written. Ticket 23 replaced "Opening a problem" above.*

**Framing**
- No cut line. Everything below is in feature 2 and built to the same standard. An order is only an order; if something can't fit, raise it at the Dec 31 checkpoint, not in the spec.
- The feature's tests use made-up problems, not STATE-1 or SCHEMA-1. Those come through the content skill, in content PRs. No second JSU-1-style exception.

**Order** (one line is roughly one ticket; `/to-tickets` sets the cut)
1. Ticket 23 (menu and routes) merges first: the made-up route needs the router.
2. Placement check for the test sandbox (below).
3. Re-layout, for every problem, with collapse buttons for the side panel and the bottom panel.
4. File format, drafts per file, the runner taking a set of files, imports between files, frames naming files, and the made-up route.
5. `typecheck`, standing alone: it needs the file format, not React. It unlocks data-model blocks for the content skill.
6. Editor tabs and the Files tab.
7. React in the test sandbox.
8. The preview sandbox and pane.
9. Drag to resize.
10. Keyboard focus in tests, and handing it back.
11. `rng`.
12. CSS files.
13. Tailwind.
14. `IntersectionObserver`.
15. Adding and deleting your own files.

**Givens:** StrictMode on for every `react-ts` problem; the sandbox runtime uses React's development build (for RTL's `act`); the spike's user-event shim when `clock` is required; the compiler gets the `tsx` loader and automatic JSX, and the acorn step strips JSX too, with a TSX case in its tests (F2-6). The exports-only build marks packages external (F2-5).

**Layout (Grant's call: CoderPad's layout, not its behaviour)**
- Side panel on the left with two tabs, Problem and Files. Editor and Preview take most of the width and height. A full-width bottom panel with two tabs, Console and Test output, with room for a third. Run, Debug and the status stay top left.
- A Run switches the bottom panel to Test output when results arrive; it stays on Console if the code did not compile or threw while loading. Each tab label carries a live summary: errors for Console, passed count for Test output.
- Applies to every problem, JSU-1 included, and replaces ticket 19's layout. Its own ticket; it doesn't depend on React. A `ts` problem has no Preview: the editor takes its space.
- One layout at every width. "Narrow layout" and "Wide layout" are retired from the glossary. Under 1,200 px the side panel starts narrower and editor and preview split 50/50. Hand check at 1,182 px with the side panel open and collapsed.
- Drag to resize with `react-resizable-panels`: minimum sizes, sizes and collapsed state remembered across reloads, double-click a divider to reset, Monaco re-measures. It lands after the preview exists; the re-layout keeps collapse buttons so nothing ticket 19 gave is lost in between. This replaces "Drag to resize" under "Pad layout".
- Glossary names: Side panel, Bottom panel, Files tab, Editor tab, Entry file. The pane is Preview. The left tab is "Problem".

**Sandboxes**
- Two per Run, from one compile: a test sandbox (hidden, with the cutoff) and a preview sandbox (visible, no cutoff, no fake clock, no tests).
- The preview starts only once the test sandbox reports the files loaded, so a file stuck or throwing while loading never starts it; the pane shows that error.
- Two runtimes, chosen by stack: today's plain one for `ts` problems, and a React one adding React, react-dom, RTL and user-event.
- **Placement check first:** the test sandbox is drawn at a fixed 1280×800, off-screen; if that fails, in view but invisible. Confirm by running it that focus, layout, `requestAnimationFrame` and `IntersectionObserver` all work there (Chromium may throttle off-screen cross-origin frames), and that focus events from a script's `focus()` are trusted. Also run 20 Runs in 20 s with the trace tools and read start times and renderer counts. The result is a decision entry. Bug bash data (Dec 26): no renderer limit by default up to 182 renderers; sharing only with the limit feature off and 82 alive; everyday Chrome at 14 to 24.

**Preview**
- Refreshes on Run only, by the button or Cmd+Enter. No live refresh, no ticket for it. Reason: one press refreshes tests and preview together, and half-typed code never runs. (Not "matches CoderPad": CoderPad's React pad reloads by itself.) Before the first Run: "Press Run to see the preview."
- Renders the entry file, `main.tsx`: a normal, visible, editable file in the set, saved in drafts, reset by Reset, checked by `typecheck`. Hidden tests never import it; the missing-export rule ignores it. Content rule: its sample data never repeats hidden-test data. No entry file: render the default export with no props.
- Reload: a fresh iframe from the last Run's compile, not the editor's text. No tests run.
- Watchdog: pings every second; no answer for 3 s removes the preview with "The preview stopped responding." and a Reload button. If DevTools may be the cause: "Use Debug to hold a breakpoint." It counts nothing while the tab is hidden and starts over when the tab is shown or a tick arrives more than 2 s late (sleep). A pure module, tested in Node with a fake time source, plus one browser test with stubbed visibility. **Grant's hand check, written into the ticket:** tab in the background for over 5 minutes, then sleep and wake; a healthy preview survives both, a stuck one is still removed.
- Debug Run turns off the test cutoff and the watchdog. Stop discards both: "Stopped. Press Run to see the preview."
- Console: the preview's output is its own "Preview" group in Console, live, with its own cap of 1,000 from each Run or Reload. Uncaught errors go to Console with mapped frames and count in the tab label; the bottom panel never switches tabs on a preview error. A render that throws shows an overlay with the message, `file:line` and Reload, caught with React 19's `onUncaughtError` (no extra error boundary).
- The preview gets no focus permission, so it can't take focus on mount. Cmd+Enter inside it is forwarded to the page.

**Focus in tests**
- The test sandbox has `allow="focus-without-user-activation"`. Tests keep focus until they end; then focus returns to where it was before the Run, only if it is still in the test sandbox.
- The test sandbox drops trusted keyboard, pointer, mouse, wheel, touch, input, clipboard and drag events, so nothing typed or clicked can change a result. Focus and blur can't be filtered that way.
- Click blocking during ordinary Runs only (capped by the 5 s cutoff); a Debug Run blocks nothing, a recorded gap. Cancelling `mousedown`'s default is not enough for the editor, because Monaco focuses itself in its own handler; tabs and buttons must still respond (Grant).
  - **Agreed (Grant, Dec 26):** from when the test sandbox takes focus until its tests end, it is cut off or it is stopped, a transparent shield with a busy cursor covers the editor and the Preview. Clicks into the preview iframe never reach the page, and the shield also keeps Monaco's own handler from running. Everywhere else, a capture `mousedown` listener on the page cancels the default without stopping the event, so focus doesn't move but buttons and tabs (Stop, the bottom-panel and side-panel tabs) still respond. Text selection in the side panel can't start meanwhile.
  - Cmd+Enter and Ctrl+Enter typed while the tests hold focus are passed to the page, as from the preview, so a Run can be restarted from the keyboard. Every other trusted key is dropped.
- When it happens anyway, in any Run: the test sandbox reports a trusted `blur` on its window during the tests, as a notice above the rows in Test output. It never says what took the focus: the sandbox only knows it left. **Wording (Grant, Dec 26):**
  - Ordinary Run: "Focus left the tests during "‹test name›". A test that checks focus or blur may have failed because of that. Press Run again and keep this window in front."
  - Debug Run: "Focus left the tests during "‹test name›". That is expected when you use DevTools. Tests that check focus or blur aren't reliable in a Debug Run."
  - With no test running at that moment, both say "during this Run".
- Gaps for the spec: keys typed while tests run are lost; in a Debug Run, a click can still pull focus out.

**Files**
- In feature 2: several editable files per problem, the Files tab, editor tabs, CSS files. Read-only files and the hidden-test hash check stay in feature 3. Reason: the content skill is built in parallel, so the format must be final before React problems are written.
- On disk: `starter/` and `reference/` with real file names, `wrongSolutions/<name>/` holding only the files each changes, `hiddenTest.tsx`, and `hiddenTypeTest.ts` when needed. The manifest lists the files in tab order and names the entry file; a Node test checks the list against the folders. JSU-1: `starter.ts` → `starter/solution.ts`, `solution.ts` → `reference/solution.ts`, each wrong solution a folder; its hidden test is unchanged.
- Hidden tests may import any listed user file by `./Name`, no extension. C9 is reworded to match.
- Imports between your files: `./Name`, `./Name.tsx`, `import './App.css'`. An unknown relative file is a compile error ("There is no file named X."); folders and `../` are errors. The missing-export rule checks each user file a hidden test imports.
- Drafts: `escape-velocity:draft:<problem ID>/<file name>`. The old JSU-1 key is copied to `JSU-1/solution.ts` on first read and removed only once the copy is saved.
- Frames, compile errors and type errors name the file (`App.tsx:12:5`); clicking one opens that tab at that line.
- Reset returns every file to its starter, after one confirmation. Cmd+Z in a tab brings back that file; ticket 12's test becomes per file.
- Starter files are fixed: no rename or delete. **Last ticket:** add files of your own and delete the ones you added. Flat names, `.ts`/`.tsx`/`.css`, unique against starter names ignoring case, reserved names refused. The list of added names lives under `escape-velocity:files:<problem ID>`. An added file has a delete button in Files, with a confirmation. Hidden tests can't import added files. `typecheck`, Monaco and the preview include them. Reset deletes them and its confirmation names them: "Deleted files can't be brought back."
- Until then every file is always open as a tab, with no close buttons; Files lists the same files.

**`typecheck`**
- **Decided 2026-12-30: yes, in ticket 52. It was to be decided in ticket 30 (Grant, Dec 26):** once the type checker's core exists, decide whether hidden tests and wrong solutions are type-checked through it, with the reference files resolved virtually and a wrong solution's files laid over them. The re-export files beside hidden tests could then go, and would never be part of the format the content skill writes. Until then (ticket 26), a one-line re-export makes a hidden test type-check. That is fine for JSU-1, but it costs one extra file per imported file in every problem, and it doesn't cover a wrong solution that imports a file it doesn't change.
- Runs only when `requires` holds `typecheck`, in a Worker with the repo's TypeScript 6.0.3 and a hand-written host (no new package). The same compiler as `pnpm typecheck` and the content's machine checks; hidden type tests never reach Monaco. Monaco's own TS is 5.9.3; where they disagree, the rows win.
- Never delays runtime rows ("checking…" until they arrive). 10 s limit: "Types not checked: took longer than 10 s", and the Worker restarts. It stays warm across Runs. Debug Run keeps the limit.
- Checks your files and `hiddenTypeTest.ts`, not the hidden runtime tests. `@types/react` 19.3.3 goes to the checker and to Monaco; your files become Monaco models, hidden files never do.
- Rows: one "Types check" row listing errors in your files; one row per `typeTest('name', () => { ... })` block, failing on a type error inside it or an unused `@ts-expect-error`; a type error outside every block fails "Type tests did not load". Never quotes the file. A Node test proves each block of a made-up problem can pass and fail.

**Runner capabilities and imports**
- Hidden tests import only `pad:test` and user files. `pad:test` adds `render` (in StrictMode), `screen`, `within`, `act`, a ready `user` (wired to the clock when `clock` is required), `rng` and `frames(n)`. User code imports only `allowedImports`.
- `rng`: seeded, the same seed every Run, the seed in a failing test's message. It doesn't replace `Math.random` in user code.
- `IntersectionObserver` is real in the test sandbox (bank §0.5: shims only where the origin blocks an API). Tests scroll for real and wait with `frames(n)`, which uses `requestAnimationFrame` saved before the clock fakes it. If the placement check shows IO never fires, that ticket stops and proposes a shim.
- CSS: `import './App.css'`, bundled by esbuild, into both sandboxes so tests see the same styles. Plain global CSS, no CSS modules; `url()` loads stay blocked. The policy gains `style-src 'unsafe-inline'`: a decision entry, as D9 asks.
- Tailwind: switched on per problem in the manifest. The installed `tailwindcss` 4.3.5's `compile()` runs in the page on class names taken from your files, before either sandbox starts; the same CSS goes to both. Preflight only when on; that problem's CSS files go through Tailwind. No new package; the preview's Tailwind moves with the app's. The ticket starts by proving `compile()` runs in the page.

**Made-up problems**
- One word: "made-up". IDs `MADE-UP-REACT-1` (props in its entry file, user-event with the clock, `rng`, several files with CSS), `MADE-UP-TYPES-1` (`typecheck` and type tests) and `MADE-UP-TW-1` (Tailwind); the focus and IO tickets add cases or small fixtures. Each has a reference solution and wrong solutions. None solves or resembles a bank problem or sprint block.
- Opened at `/made-up` and `/made-up/<id>`, under `pnpm dev` only, not on the main menu. `madeUpManifests.ts`'s comment changes from "never appear in the app" to "only on the dev-only made-up route".

**Suite time** (a decision entry that updates D5's revisit line)
- Each ticket records the suite's time before and after: the median of three runs on a quiet machine.
- When the median passes 45 s, the next ticket is "make the suite faster", proposed to Grant with measurements. It is not a halt, and it measures memory too: the suite needs about 10 GB free at its peak, and parallel browser files raise that.
- Backstop: stop and tell Grant if one ticket adds more than 5 s or the suite passes 60 s. No test is trimmed or skipped to get under; test-config changes still ask first.
- Baseline from the bug bash: 21.3 to 24.5 s with 467 tests on a quiet machine. The commit hook runs the whole suite.

**Dependencies:** the spec lists four with versions: `@testing-library/react`, `@testing-library/dom`, `@testing-library/user-event`, `react-resizable-panels`. Grant installs them once, before the first ticket, so no ticket stops for an install. (Ticket 23's `react-router` is installed with ticket 23.)

**For later, out of scope here (Grant, Dec 26)**
- A third bottom tab, "Tests": the hidden tests shown blurred, with a click to unblur. Orbit only; unblurring is recorded as help used. It changes O6 when it is built.
- AI assistance, when it arrives: probably a sidebar that slides in from the right. The other option is a third tab beside Problem and Files.
- Editor tabs now arrive in feature 2. "Placement decisions" made each worked-example approach its own bank entry because the pad had no tabs; whether worked examples move to tabs is the content track's call.

## Feature 3, `pad-mock-api`

- At least 5 of the 10 Orbit practicals use it: sessions 1, 2, 4, 9 and 10.
- Must cover list, create, search with variable latency, a seeded failure rate and cursor pagination.
- O2 (where it runs) needs its spike before the spec.

## Feature 5, `modes-timer`

- It must model a set of five timed parts, not one problem.
- **Re-solves start from blank.** Drafts are keyed by problem ID, so opening an old problem shows the old answer. Resetting it deletes that answer. A re-solve needs a fresh draft that keeps the earlier one.
- **The draft's storage key is `escape-velocity:draft:<problem ID>`** (ticket 12, `src/pad/draftStore.ts`). Changing its format orphans every saved draft, and a fresh draft per re-solve will change it. Decide then: move the old drafts across, or accept losing them. Ticket 12's review asked for a decision entry; none was written.
- Settle O12 and O14 here, and O5 for what Ascension forces.

## Feature 8, `shape-items`

- Settle O15 (how no-code answers are checked), including the clash with "No self-score".
- Up to about 132 items: about 100 Orbit (60 base plus up to 40 stretch) and 32 Ascension. The ladder's checklist was updated on Dec 23.

### Data-model blocks (Grant, Dec 23)

- **Types:** checked automatically by hidden type tests (`typecheck`, feature 2).
- **Shape, state and invariant:** checked against an answer key shown after answering.
- **One field per answer.** Never one text area holding A, B and C. Each answer is quick to type.
- **Later ticket: a model call to judge the invariant** (agreed Dec 23). It suits free text, since a correct invariant can be worded many ways. It needs the local server and API key, and `docs/product.md` puts AI in v3. The answer key ships first, then the model call as its own ticket.
- **Save the typed answers from day one** (agreed Dec 23). There is no database until `attempt-log`, so feature 8 has to decide where they live, for example `localStorage` with an export. The baseline and later test days can then be scored by the same method, or the comparison isn't fair.

## Feature 6, `attempt-log`

- **Grill this one in detail (Grant, Dec 24).** Each attempt has to record everything a robust dashboard needs, so the dashboard is mostly solved by getting this right. See "Grind hours dashboard" below.
- **A starting list for the grill, proposed by Claude, not decided:**
  - What: problem ID, its pool (Orbit or Ascension) and its type (DSA, data model, practical, shape item, Star Charts).
  - When and how long: start, end, and active time; the Target and Window that applied; overtime.
  - Result: pass or fail, tests passed out of how many.
  - Cold or not: first attempt at this problem, and whether its tests or a solution had been seen.
  - Help used before submitting: hints, nudges, solutions opened (see "Hints, nudges and help used").
  - Shape of the attempt: number of Runs, time to the first Run and to the first pass.
  - For Ascension: which set it belonged to and its place in the set.
  - The final code, the problem's version, and free notes.
- **The gap the grill can't fix later:** the baseline and the first sessions happen before this feature exists. Whatever is logged by hand until then should use the same fields, at least type, time, result and cold or not, so it can be loaded in.

## Grind hours dashboard (Grant, Dec 24)

*A rough idea. Not soon.*

- **What:** a simple dashboard of hours spent by type of work: Star Charts, Ascension, Orbit and so on, each in its own colour, with hours for each and a total.
- **The chart:** a half circle, like a speedometer. The usual names are a **half-donut chart** (also "semi-circle donut") when it is split into coloured segments, and a **gauge** when it shows one value against a target.
- **Other stats:** cold completion success rate, and something that shows progress and improvement over time.
- **Not placed.** It needs saved reps, which arrive with `attempt-log` (feature 6): problem, mode, time, pass or fail.
- **To settle when it is planned:**
  - Does `attempt-log` record what this needs: time per rep, the pool or type, and whether the attempt was cold?
  - Hours logged by hand before `attempt-log` lands should note the type too, so they can be loaded in later.
  - What counts as an hour: time with a Run in progress, time with the pad open, or the timer from `modes-timer`?

## Housekeeping

- **Ticket 17 was triaged on Dec 23 and built on Dec 24 (PR #19).** The ticket file in the repo is now the record; `docs/private/ticket-17-triaged.md` is an out-of-date copy and can be deleted. What prompted two of its answers, seen in the ticket 13 demo: with the function commented out, the pad says "Did not compile" and the console shows "solution.ts: No export named `debounce`." with the backticks as typed. Two wording questions to add to the ticket: the pad's console shows text as written, so the runner's own messages should not use backticks; and "did not compile" reads as untrue for code that is valid but lacks the export. Top-level logs never run in that state, by design.
- **Ticket 18's flake came back once (Dec 23, during ticket 14).** One full `pnpm test` run of four failed on the first test of `JSU-1.browser.test.ts` ("all pass for the reference solution", after about 3 s). Vite did not reload the page in that run, and the error text was not saved. If it happens again, keep the whole output before re-running. A rule for the harness: an agent saves a failed run's full output before it retries.
- **Stack frames and recursion (ticket 14, run through the pad Dec 23):** a throw 15 calls deep shows 10 frame lines, nine of them the same self-call, and loses the call that started it. Recursion is common in the DSA items, so consider two small changes before the sprint: collapse repeated frame lines into one with a count, and raise `Error.stackTraceLimit` in the sandbox.
- **For ticket 16's triage (seen in the ticket 14 hand check, Dec 23):** the compiled script now has a name, `pad-run.js`, so every error in DevTools carries a link such as `pad-run.js:47:17`. One click opens that script in the Sources tab, and it holds the hidden test's code beside the user's. Before ticket 14 it was an unnamed script and harder to find. This sharpens the ticket's open question on debugging without the Sources tab showing the hidden tests, and matters most for Ascension.
- **Ticket 15 is merged (Dec 24, PR #18).** It was parked overnight with four tests skipped; the fix for the suite was to make the stuck-Run tests use loops that end by themselves (`getStuck()`), since endless loops spin a core for about 10 s and slow every sandbox started after them. The full record is in ticket 15's Notes and in `docs/bug-bash.md`.
- **Ticket 20 was rewritten on Dec 25: `.scratch/pad-run-ts/issues/20-draft-a-run-whose-sandbox-did-not-start-tries-again.md` ("A Run whose sandbox did not start tries again by itself").** Ticket 21 took over its core. What is left is the wait and the retry at the renderer process limit. **Not built (Grant, Dec 26, at the bug bash).** The draft stays parked. Revisit if "The sandbox did not start" is ever seen in real use. It is not a file in the repo. The next free ticket number is 52 (22 and 23 were written on Dec 25; 24 to 48, feature 2's, on Dec 26; 49 on Dec 27; 50 on Dec 28; 51 on Dec 29).
- **Bug bash after the first build phase (Grant, Dec 23):** once feature 1's tickets through 20 are merged. The doc is `docs/bug-bash.md`. It holds the stuck-Run issue in full, the checks to run, and a findings table.
- **From the bug bash (Dec 26), for the next ticket that touches the spec: two lines for "Known gaps".**
  - "With no process-limit switch set, sandboxes share a process only when Chromium's `RemoveRendererProcessLimit` feature is off and 82 renderers are alive. The feature is on by default in Chrome 159. Everyday Chrome was measured at 14 to 24 renderers (Dec 26 2026)."
  - "`pnpm test` needs about 10 GB of free memory at its peak. One run under memory pressure failed 3 tests, each on a wait that ran out. That is one run, so the cause is not proven."
  - **Working rule beside the second line:** one `pnpm test` at a time, never alongside another heavy session.
- **Bug bash, still open (Grant, by hand, after ticket 23):** checks 1, 4, 5 and 8, and the "Other things to check" table in `docs/bug-bash.md`.
- **Measurement scripts are kept in `scripts/measure/trace-tools/` (saved Dec 24), with a README.** The suite tracer is at the top level. `leak/` holds the scripts that drive the pad in Chrome: stuck-Run timings, the loop-that-ends check and the process-limit trials. They need a built pad first: `pnpm exec vite build --outDir scripts/measure/trace-tools/leak/pad-dist`. `measure.mjs`, `measure2.mjs` and `share.sh` were copied but not re-run. **For ticket 16's triage:** the `leak/` scripts wait for the pad's exact "Stopped after 5 s" status text, so changing that text breaks them. Update them in that ticket.
- **Ticket 21 (the flaky suite) is merged (Dec 25, PR #20).** Before: 20 of 60 plain runs failed. On the merged code: 20 of 20 plain runs at 19.4 to 20.0 s, and 3 of 3 with a 1.5 s late start; 419 tests. The sandbox now sends "started" itself, the cutoff counts from it, a 10 s start limit ends a Run whose sandbox never comes up ("did not start"), and tests wait for a Run's own end. Decision D11. What slowed the Mac on Dec 24 was never measured; memory pressure is a candidate. **Left as they are, from the PR review:** two commit bodies (`c94b6ee`, `68eff7b`) don't say what was verified, `6abcc36` cites D11 two commits before it is added, and the late-start proof is 3 runs where the ticket first asked for 10.
- **Four template changes came out of tickets 15 and 21.** They are rows 12 to 15 in `docs/harness-template-todo.md`.
- **Ticket 16 (Debug Run) is merged (Dec 25, PR #21).** The ticket file in the repo is the record. One call made mid-build: the stuck-file test uses `getStuck()`, not a literal `while (true) {}`, and the ticket says so; the literal case is Grant's hand check with the real Debug and Stop buttons. It is the last ticket of feature 1 that is planned to be built before the bug bash.
- No CI yet. A GitHub Actions workflow for lint, typecheck and test would prove each PR's checks.

---

## Folded in

- **Pad layout (Dec 23):** the "Tests" panel renamed "Test output" in the app, spec and glossary; Console above Test output; the narrow layout under 1,200 px of pad width (split screen is 1,182 px); collapse buttons for Problem, Console and Test output; glossary rows for Narrow layout and Wide layout. Ticket 19, PR #14, merged Dec 23.
