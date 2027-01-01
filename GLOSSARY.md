# Glossary

The words this project uses, so specs, tickets, tests and code all say the same thing. Draft (Dec 18 2026): rows marked * are a reading of SPEC.md v0.2 that Grant hasn't confirmed. Rows added Dec 22 2026 and marked * are names still to be confirmed in their feature's grill.

## Modes and sessions

| Term | Meaning | Don't say |
|---|---|---|
| **Orbit** | The relaxed practice mode: optional stopwatch, hints allowed, free retries. | practice mode, easy mode |
| **Ascension** | The high-stakes mode that simulates interview pressure: fixed countdown, no hints, pass/fail. | trial mode, hard mode |
| **Rep** * | One sitting on one problem, in either mode. | session, run |
| **Trial** * | A rep done in Ascension. | test, exam |
| **Attempt** * | The saved record of a rep: problem, mode, final code, time, result. | submission, log entry |
| **Verdict** | The pass/fail result of a trial. | score, grade |
| **Pass** | Every Core test green inside the Window. | |
| **Continue** | The button shown when the countdown expires. Pressing it starts overtime. | |
| **Overtime** | Work done after Continue. Saved and shown in review; never counts toward the verdict. | extra time |
| **Interview mode** | The editor preset with autocomplete, highlighting and hover hints off. | strict mode (that's React's) |

## Problems

| Term | Meaning | Don't say |
|---|---|---|
| **Problem** | One entry in the question bank, with a stable ID such as `JSU-1`. | question, challenge, exercise |
| **Warmup** | The bank's older word for an Orbit building block: a short exercise (3–10 min) that builds one fundamental a problem depends on. IDs `W01`… (O16) | drill |
| **Pool** | Which mode a problem is written for: Orbit or Ascension. A problem belongs to one pool, never both. | track, bank (the bank holds both pools) |
| **Building block** | A short Orbit problem that teaches one fundamental: one DSA pattern, one data-model shape or one practical skill. Its block kind says which. Warmups are building blocks (O16). | drill, piece, mini-problem |
| **Main menu** | The screen the app opens on, with a choice of Orbit or Ascension. Later also Star Charts. | home, start screen, lobby |
| **Codename** | The themed name an Ascension problem is shown by, in place of its title, in lists, URLs and the problem panel. It says nothing about the problem. | alias, nickname |
| **Ascension set** * | A group of timed Ascension parts done in one sitting and used once. Not a "Set" in the sense below. | battery, exam |
| **Shape item** * | A short no-code item: read a small spec, then name its data shape, its state and its invariant. | quiz, flashcard |
| **Set** | An ordered group of problems, easiest first. | collection, playlist |
| **Seed** | One of the six problems v0 ships with. | |
| **Contract** | What a problem pins so hidden tests have something fixed to query: export names, signatures, roles, labels, visible strings. | interface, API |
| **Manifest** | A problem's typed data file: everything the pad shows about it, the capabilities it requires and the imports it allows. Once a problem is implemented, the manifest is the only home for that text: it is cut from the question bank, whose entry keeps the ID and title, a pointer to the manifest, its tags, and the design notes the pad never shows. | config, metadata |
| **Files list** | The names of a problem's files, in tab order, in its manifest. The starter and the reference solution hold exactly these files. The contract describes the first one. | file set, starter files (those are the files themselves, in the starter folder) |
| **File rules** | Which names a user's file may have: flat, ending in `.ts`, `.tsx` or `.css`, not a declaration file, not reserved, and never a name that one import could take for another file's. Also what a relative import may name: one of the problem's files, as `./Name` or `./Name.ext`. | naming rules, import rule (that's the rule about packages) |
| **Starter** | The code a problem opens with: its starter files, one for each name on the files list. It pins the contract and nothing more. | template, boilerplate |
| **Reference solution** | A correct solution kept in the repo to prove the hidden tests pass. Never shown in the pad. | answer, model answer (the "optimal solution" is the v3 review feature) |
| **Wrong solution** | A deliberately broken solution kept in the repo to prove a hidden test or a type row can fail. | mutant (that's the `mutants` capability) |
| **Made-up problem** | A whole problem, with its starter, hidden tests, reference solution and wrong solutions, made to try the pad with and never for practice. It neither solves nor resembles a real one. Its ID starts with `MADE-UP-` and its title with "Made-up". Only a dev build shows it, at `/made-up`. | fake, sample, dummy or example problem |
| **Core** | The requirements that each have a hidden test. Core decides pass. | requirements, acceptance criteria |
| **Design bar** | Qualities judged by model review from final code and snapshots. Never gates pass before model review exists. | code quality score |
| **Target** | Interview pace for an experienced candidate, in minutes. Informational. | |
| **Window** | The Ascension countdown for a problem: 1.5 × Target, rounded up to 5 minutes. Only the user edits it. | expected time, time limit |
| **Stretch** | Extras to attempt if time remains. Later: the top tier. | bonus |
| **Redirect** | A mid-run requirement change ("new intel"). Later. | |
| **Tier** | Later: Core → Tests → Stretch, with the result recording the highest tier reached in time. | level (that's the MODEL problems) |
| **Trap** | A known wrong turn on a problem. `[code]` shows in final code; `[process]` shows only in snapshots or narration. | |

## The pad

| Term | Meaning | Don't say |
|---|---|---|
| **Pad** | The working screen: editor, Run, console, test output, preview. v0 is the pad alone. | IDE, playground |
| **Side panel** | The panel at the left of the pad, beside the editor. Its tabs are Problem, which shows the problem, and Files, one open at a time. It can be collapsed to a thin strip. | left column, sidebar |
| **Files tab** | The side panel's tab that lists the problem's files, in the order of the files list. Clicking one selects its editor tab. | file tree, explorer |
| **Editor tab** | The editor's tab for one of the problem's files. Every file has one, in the order of the files list, always there and with no close button. One is selected at a time. Each file keeps its own text, undo history and draft. | file tab (the Files tab is in the side panel) |
| **Bottom panel** | The panel under the side panel and the editor, as wide as the pad. Its tabs are Console and Test output, one open at a time, and each tab's label sums up what it holds. It can be collapsed to its tabs. | output panel, drawer |
| **Run** | Pressing Run: the code and its tests execute once. A rep usually has many Runs. | execute, submit |
| **Draft** | The user's current code for one file of a problem, kept in the browser so a reload doesn't lose it. Each file has its own. Not an attempt: nothing about it is logged. | autosave, saved code |
| **Submit** * | Ending a rep and handing it in for the verdict and review. | finish, run |
| **Runner** | The part that compiles the user's code, executes it in the sandbox and reports to the console, preview and test output. | executor, engine |
| **Sandbox** | The isolated iframe the runner executes code in. | container, VM |
| **Test sandbox** | The sandbox the hidden tests run in. It is hidden from the user but really drawn, at 1280×800 whatever the window's size, so layout, animation frames and observers are real in it. Focus is too, for a `react-ts` problem only. A sliver of it, 1 px high along the window's top edge and almost transparent, is left uncovered by the app, because Chromium slows the animation frames of an iframe it never draws to one a second. It shows no scrollbars, except inside a shadow root or an iframe in it. In an ordinary Run of a `react-ts` problem it is removed when its tests are done, so output from a late timer is lost. A `ts` problem's lives on to the cutoff, and a Debug Run's until the Run is discarded; one that lives on after a `react-ts` problem's tests, or after its file threw while loading, is no longer drawn and can't take focus. | test iframe, hidden iframe |
| **Cutoff** | The point at which the runner removes a Run's sandbox: 5 seconds after the sandbox says it is alive ("started"), so an infinite loop can't run forever. It doesn't count the time the sandbox takes to start; the start limit covers that. A Debug Run has none, and an ordinary Run of a `react-ts` problem whose tests finish never reaches it: its sandbox is removed then. Not the Window. | time limit, timeout, countdown (that's Ascension's) |
| **Debug Run** | A Run with no cutoff, started by the Debug button, so the user can hold a breakpoint as long as they like. Its sandbox lives until the user presses Stop, starts another Run, or the pad goes away. It keeps the start limit. | debug mode, debug session |
| **Start limit** | How long the runner waits for a Run's sandbox to say it is alive: 10 seconds. If it is reached, the Run ends as "did not start". | startup timeout |
| **Console cap** | The most console calls a Run may make before its output is cut: 1,000. It counts calls to the eight console methods the pad's console shows, and at the cap they stop reaching both that console and DevTools. Each shows one notice. | log limit, output limit, truncation (an entry cut at 10,000 characters is a different thing) |
| **Capability** | Something the runner does for a problem that requires it, named by a code (question bank §0.2): a helper it supplies to tests, such as `clock` or `mock`, or a check, such as `typecheck`. | plugin, feature |
| **Hidden test** | A test the user can't read. The test output shows its name, its result and the failing assertion, never its source. | secret test |
| **Type check** | Checking the types of the user's files, beside a Run, on a problem that requires `typecheck`. It never holds up the hidden tests, and it ends with its Run. | compile (that only strips the types) |
| **Type check options** | The one list of TypeScript options that the user's code is held to. The type check and the editor both use it. | tsconfig (that's the repo's own code) |
| **Hidden type test** | A problem's file of named `typeTest` blocks, each saying what the user's types must allow or refuse. The user can't read it, and it never runs. | type spec, type assertions |
| **Type row** | A result of the type check, shown after the hidden tests' rows. The first is "Types check", which lists the type errors in the user's own files. Then there is one for each block of the hidden type test, with its name and at most a hint. | type test result |
| **Test output** | The bottom panel's tab that shows each hidden test's name, its result and the failing assertion, then the type rows. It shows what the tests reported, not the tests. | tests panel, Tests |
| **Preview** | The pane that renders a React problem live. | output |
| **Mock API** | The built-in fake API problems call: seeded by default, scriptable by tests. | fake server, stub |
| **Request log** | The record of every mock API call that tests assert against. | network log |

## History, review and theme

| Term | Meaning | Don't say |
|---|---|---|
| **Snapshot** | A saved copy of the code during a trial: every ~60 s and on every Run. | checkpoint, autosave |
| **Replay** | Stepping through a trial's snapshots afterwards. | playback |
| **Hint ladder** | Orbit-only hints in three steps: nudge → direction → points at the specific bug. Never code. | help |
| **Review** | Model feedback after submit: rubric score, the optimal solution, tips. | feedback, grading |
| **Arbiter** | The 3D character who watches a trial and delivers the verdict and review. | judge, council (the council is the story; the Arbiter is the character) |
| **Briefing** | A short chat with the Arbiter before the clock starts. | |
| **Narration** | Optional recorded and transcribed talking-through during a trial. | voice mode |
| **Study log** | A third log type for reading, walkthroughs and review. | |
