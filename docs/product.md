# Escape Velocity: Product doc (v0.4, Dec 22 2026)

A local, CoderPad-style practice app for coding interview reps, with a cosmic theme. Train in **Orbit**, then face the **Ascension** trial: make the pressure of a real interview feel small through reps.

**Status:** feature 1 (`pad-run-ts`) is being built, ticket by ticket.

**How this doc is used.** This is the roadmap and the standing rules. It is not a build spec. Each feature in the Phases table goes through the harness on its own (`/grill-me` → `/to-spec` → `/red-team` → `/to-tickets` → `/implement`), and its spec lives in `.scratch/<feature>/spec.md`. Domain terms are defined in `GLOSSARY.md`. Problems live in `docs/question-bank.md`.

**What changed from SPEC.md v0.2 (Dec 15).** Nothing was removed; things were re-ordered or deferred.

- **Phases re-ordered.** The plain pad is v0. The two modes and the countdown are v1. Every later phase moved back by one.
- **Question-bank rules folded in:** the pass rule, Target and Window, runner capabilities, the six seeds.
- **Early versions are JavaScript, TypeScript and React.** SQL joins Python and the other languages on the later list.
- **Added:** CSS and Tailwind in the preview. A note on Node.
- **Decisions:** four were confirmed on Dec 18 and are listed near the end. Six are still open, each with a proposed answer for Grant to confirm or change.

**What changed in v0.4 (Dec 22).** Nothing was removed; the build order moved and the content plan grew.

- **Two pools.** A problem belongs to Orbit or to Ascension, never both. Orbit is mostly short building blocks; Ascension is full problems, attempted cold and used once. See "Two pools".
- **Build order.** `modes-timer` moves ahead of `pad-interview-mode`, and a new feature, `shape-items`, joins. Feature numbers stay fixed as names. See "Phases".
- **DSA comes in early**, as building blocks that run on the plain pad.
- **Problem content is agent-written and agent-reviewed** (O13, now confirmed). See "How content is written".
- **Syntax themes** follow the cosmic look and land with `base-theme`.
- **Decisions:** O13 is confirmed, with three new confirmed entries (O17 to O19). O14, O15 and O16 are new and open.

---

## Goals

1. **Practise in real interview conditions.** A CoderPad-like editor with switches to turn off autocomplete, highlighting and AI.
2. **Measure real progress.** Every rep is logged, so times and completion trend over time instead of being guessed.
3. **Get feedback without the tool doing the work.** Hints never write code. Review comes after submission.
4. **Be a public portfolio piece.** Clean, documented, explainable end to end in an interview.

## Non-goals (for now)

- Hosting it online or multi-user accounts. It runs on one machine.
- An AI that writes, completes or fixes code for the user. Ever.

## Product rules

These hold in every phase. A feature spec must not contradict them. Once the repo exists, the ones someone could reasonably reverse become `DECISIONS.md` entries.

- **The app never writes code for the user.** No AI completion, no fixes, no code in hints. The editor's built-in TypeScript suggestions are not AI; interview mode switches them off.
- **The timer never changes automatically.** Only the user edits a problem's Window. Progress means getting further inside the same Window, not a shorter Window. (How this reads once each Ascension problem is used once is open decision O14.)
- **Pass rule:** an Ascension trial passes when every Core test is green inside the Window. Anything after Continue is overtime and can't pass the trial.
- **The design bar never gates pass/fail** until model review exists (v3). After that it is reported, not gating, unless a later decision says otherwise.
- **Overtime is kept, not counted.** It is saved and visible in review.
- **No self-score.**
- **Hints are Orbit-only** and locked in Ascension.
- **One pool per problem.** A problem belongs to Orbit or to Ascension, never both. The same family can appear in both, as different problems. (Dec 22)
- **Ascension stays cold.** No view, shuffle, rotation or agent shows, quotes or summarises an Ascension problem to the user before its trial. (Dec 22)
- **One machine.** No hosting, no accounts.
- **The API key stays on the local server**, in `.env`. It never reaches the browser.
- **Model choice is a setting**, never hard-coded.
- **3D never costs typing.** The editor, requirements, console and tests stay flat and readable on top; the background nearly freezes while typing; reduced-motion settings are respected.

---

## Phases

Each numbered feature is one pass through the harness. Later phases are lists for now and get cut into features when they come up.

**Feature numbers are names, not the order.** They stay fixed so older specs, tickets and decisions keep pointing at the right feature. The tables below list features in build order (re-ordered Dec 22).

**Runner spike (done Dec 18):** a throwaway spike outside the repo proved the approach: TypeScript and TSX compile in the browser, run in a sandboxed iframe and are tested there. Its findings are in `docs/runner-spike-notes.md`; none of its code is kept.

| Phase | What it is | Features |
|---|---|---|
| **v0** | **The pad.** A plain CoderPad-style environment for JS, TS and React. | 1 `pad-run-ts` · 2 `pad-react-preview` · 3 `pad-mock-api` |
| **v1** | **The two modes.** Relaxed Orbit and high-stakes Ascension. | 5 `modes-timer` · 8 `shape-items` · 6 `attempt-log` · 4 `pad-interview-mode` · 7 `base-theme` |
| **v2** | **History and the bank.** | Attempt history views (Orbit and Ascension logs) · snapshots + replay · bank browser (tags, sets, shuffle, warmups) · real-API proxy · settings |
| **v3** | **AI review and the full theme.** | Hint ladder · model review and scoring on submit · optimal solution · full 3D scenes for both modes · the supernova · the 3D Arbiter · 3D mode transitions |
| **v4** | **Pressure features.** | Narration recording + review · Arbiter questions with time cost/bonus · briefing chat (model speed tests first) · process steps (hidden until submit) · study log · Python |
| **Later** | | Tiers (Core → Tests → Stretch) · mid-run redirects · SQL problems (`docs/question-bank-later.md`) · a real Node runner · other languages (Java, Go, …) · VS Code editor themes |

**Practice-ready point:** once features 1, 2, 3, 5 and 8 have landed, the app can run a full Orbit session and a full Ascension set with no workarounds. Everything is still built to the same standard; only the order changed.

### v0 features

| # | Feature | What the user can do when it lands | Seeds | Runner capabilities |
|---|---|---|---|---|
| 1 | `pad-run-ts` | Open a problem, write TypeScript in the editor, press Run, read console output and per-test results. | JSU-1 | `clock` |
| 2 | `pad-react-preview` | Solve React/TSX problems with a live preview pane, styled with CSS files or Tailwind, in a problem with several editable files (Dec 26). | STATE-1, SCHEMA-1 | `rtl`, `user-event`, `rng`, `typecheck`, the editable part of `multi-file` |
| 3 | `pad-mock-api` | Solve problems that call an API, and problems with read-only files. | APP-1, API-1, DBG-1 | `mock`, `req-log`, the rest of `multi-file` (read-only files and the hidden-test hash check) |

**Multi-file moved forward in part (Dec 26).** Several editable files per problem, editor tabs and CSS files land in feature 2, so a problem's file format is final before React problems are written. Read-only files and the check that protects hidden tests stay in feature 3.

v0 has no server and no database; both arrive in v1 with `attempt-log`. The one thing v0 keeps is the user's draft code, which lives in the browser (`localStorage`, one key per file of each problem, from feature 2) so a reload doesn't lose it.

### v1 features

| # | Feature | What the user can do when it lands |
|---|---|---|
| 5 | `modes-timer` | Choose Orbit (optional stopwatch) or Ascension (countdown from the Window, Continue into overtime, pass/fail on a basic Arbiter verdict screen). Since Dec 22 it also covers the two pools and Ascension sets: several timed parts in one sitting. Its grill settles O12 and O14. |
| 8 | `shape-items` | Answer short no-code items: read a small spec, then name its data shape, its state and its invariant, and check the answer against a key. Timed, so accuracy and speed can be tracked. New on Dec 22; how answers are checked is open decision O15. |
| 6 | `attempt-log` | Have every rep saved: problem, mode, final code, time, pass/fail, tests passed, overtime code, notes. Brings in the local API and SQLite. |
| 4 | `pad-interview-mode` | Switch autocomplete, highlighting and hover hints off. Moved here from v0 on Dec 22: Ascension forces most of these settings anyway (O5). |
| 7 | `base-theme` | See the cosmic look: Orbit and Ascension styling, the gold frame, a simple 3D starfield. Also matches the editor and its syntax colours to the theme. |

---

## Two modes (v1; hints and model scoring arrive in v3)

| | Orbit (practice) | Ascension (trial) |
|---|---|---|
| Purpose | Learning | Proving it under interview conditions |
| Timer | Optional stopwatch, off by default | Fixed countdown from the problem's Window |
| Hints | Available (small, never code) | Locked |
| Editor | Autocomplete on or off, user's choice | Interview mode: no autocomplete, no AI |
| Retries | Free | One trial per attempt (open decision O4) |
| Failed test detail | Shows the failure message and the raw expected/actual values | Shows the failure message only; the expected/actual line is hidden, so the user has to log values themselves |
| Scoring | None required | Pass/fail by Core tests; model-scored after submit from v3 |
| Log | Orbit log | Ascension log |

A third log type ("study": reading, walkthroughs, review) arrives in v4. Time per log type is tracked separately.

## Two pools (Dec 22)

Orbit and Ascension are two separate pools of problems as well as two modes. Each problem is written for one of them.

| | Orbit pool | Ascension pool |
|---|---|---|
| What | Mostly short **building blocks**, each teaching one fundamental: one DSA pattern, one data-model shape or one practical skill. Easier than Ascension. | Full, interview-sized problems that combine several building blocks |
| Help | A worked example first for a new pattern; hints allowed | None. Cold and timed, like a real round |
| Repeats | Re-solved on a schedule; later repeats use variants | Never. Each problem is used once |
| Grouping | Sessions of a few blocks | **Ascension sets**: several timed parts in one sitting |
| Purpose | Make each piece automatic | Measure whether the pieces hold up together |

- **No duplicates.** A problem in one pool never appears in the other. The same family can appear in both, as different problems.
- **Building blocks chain.** A practical block can start by rebuilding the core of an earlier one, then add the new skill.
- **Ascension stays cold.** Ascension problems stay out of every practice view, shuffle and rotation.
- **Results compare like with like.** Each Ascension problem is tagged by how cold it is (never trained, partly trained, or a variant of a known family), and only results with the same tag are compared.
- The modes table above was written when a mode was a way to run any problem. Where the two disagree (retries, and progress inside the same Window), see open decision O14.

## Timer rules (v1)

- **Orbit:** stopwatch, one click to turn on. Records time, no pressure.
- **Ascension:** countdown from the problem's **Window**.
  - Each problem has a **Target** (interview pace for an experienced candidate, informational) and a **Window** (1.5 × Target, rounded up to the next 5 minutes). v0.2 called the Window "expected time".
  - Windows are rough estimates, tuned by hand as problems get tested.
  - The timer never changes automatically. Only the user can edit it.
- **On expiry:** a **Continue** button. Anything written after it is logged as **overtime**: saved, visible in review, but it doesn't count toward that run's result.

## How an Ascension trial is judged

**v1–v2: pass/fail.** A trial passes when every Core test is green inside the Window. (v0.2 said "core requirements are met and tests pass"; the bank's wording replaces it because it is checkable.)

**From v3:** the design bar is reported from model review.

**Later: tiers.** Core → Tests → Stretch features (extras to keep going if time remains), with the result recording the highest tier reached in time.

---

## Question bank

The content and its rules live in `docs/question-bank.md` (49 problems, 67 warmups). This section is the summary.

- **Each problem:** prompt, starter code, a contract, Core requirements with hidden tests, a design bar, Target and Window, tags (e.g. `typeahead`, `two-pointers`, `forms`, `async`), type (`practical`, `api`, `debugging`), plus format, stack and difficulty.
- **Stacks in early versions:** `react-ts`, `ts`, `vanilla`. `sql` is deferred.
- **DSA comes in early as building blocks** (Dec 22): one pattern each, runnable on the plain pad as soon as feature 1 lands. A larger DSA bank can still come later.
- **Fields for pools and building blocks** join the manifest once it has been proven on JSU-1 (after ticket 08 of `pad-run-ts`): pool, block kind (DSA, data model or practical), family, shape, time box, and the block it chains from.
- **v0 loads the six seeds** from files. Browsing comes in v2:
  - **Shuffle:** random problem, optionally filtered by tag, type or set.
  - **Problem sets:** curated groups of related problems (e.g. "UI state", "async patterns", "binary search family"), ordered easiest first.
  - **Pick directly** from a set or the full bank.
  - Interleaved shuffles and the bank's mixed sets support the mixed-practice finding from the research.
- **Warmups** are short, Orbit-only exercises that feed a problem (open decision O10). Since Dec 25 they are one unit with building blocks (O16): a warmup becomes an Orbit building block with a block kind.
- **Status:** the six seeds are `ready`. The rest load as `draft` and are tightened when each is implemented.

### How content is written (Dec 22, O13)

Problem content is written and reviewed by agents, so Grant never reads a hidden test or a reference solution before solving the problem.

- **Machine checks are the gate.** The reference solution passes every hidden test, every hidden test is failed by at least one wrong solution, and the starter matches the contract.
- **Fresh reviewer sessions judge the rest:** whether the prompt is clear, the tests are fair, the difficulty fits and the wording is our own. One or two reviewers per change (proposed: one for Orbit, two for Ascension).
- **The review happens inside the agent session**, before the PR is opened, so no review comment quotes test or solution code.
- **Content goes in its own PRs**, separate from app code. Grant merges them without opening the files.
- **Anything written for Grant** (review findings, summaries, PR descriptions) gives names, counts and check results only.
- **Prompts are written in our own words.** No problem statement is copied from another site.
- **Feedback from practice is a bug report.** If a problem turns out unfair or sloppy, the fix goes through the same route.
- **JSU-1 is the one exception:** it doubles as the runner's test fixture, and its tests and solutions are reviewed by hand.
- This becomes a project skill once the machine checks exist (after ticket 08 of `pad-run-ts`).

## Editor

- Monaco (the VS Code editor) with TypeScript type checking. (v0)
- **Interview mode:** autocomplete, highlighting and hover hints off. (v1, feature 4; open decision O5)
- **Syntax themes:** designed for the cosmic look and built from the app's colour tokens, possibly one per scene (cool blues and violets for Orbit, gold accents for Ascension). Lands with `base-theme` (feature 7). Importing VS Code themes is on the later list: it needs a TextMate-grammar highlighter such as Shiki, because Monaco's built-in highlighter recognises fewer kinds of token.
- React/TSX preview pane for UI problems, with CSS and Tailwind available. (v0, feature 2)
- Settings: theme, font, size, tab size, word wrap, minimap, keybindings (Vim later). (v2)

## Run, tests and console

The **runner** is the part that compiles the user's code, executes it in a sandboxed iframe, and reports back to the console, the preview and the test output panel.

- **Run** executes JS/TS in the sandbox.
- **Console that just works:** `console.log` prints objects and arrays expanded and readable; errors show the line number; one-click clear.
- **Test output panel:** per-test pass/fail with the failing assertion shown. Tests are hidden: the panel shows each test's name, its result and the failing assertion, never the test source.
- **Test environment** (bank §0.5): tests run in the real-browser iframe; StrictMode is on for React problems; the user's file is evaluated once per Run for now, a recorded deviation from the bank's fresh module instance per test (see "Inside a Run" in `.scratch/pad-run-ts/spec.md`; revisit when the first problem with module-level state is implemented); dates use a pinned formatter; time and ids come from the shared clock and an injected id generator.

### Runner capabilities

These are the helpers the runner supplies to tests (bank §0.2). They arrive with the first problem that needs them.

| When | Capabilities | Needed by |
|---|---|---|
| v0, feature 1 | `clock` | JSU-1 |
| v0, feature 2 | `rtl`, `user-event`, `rng`, `typecheck`, editable `multi-file` (Dec 26) | STATE-1, SCHEMA-1 |
| v0, feature 3 | `mock`, `req-log`, read-only `multi-file` and the hidden-test hash check | APP-1, API-1, DBG-1 |
| With their problems | `url-shim` (UI-2) · `storage-shim` (HOOK-1) · `helpers` (RT-1) · `mutants` (TEST-1, TEST-2) · `fixture` (DOM-1, DOM-2, GAME-2) | Draft problems |
| Later | `sql` | SQL-1, SQL-2 |

## APIs

- **Mock API** (v0, feature 3): realistic data, adjustable latency, failures, wrong status codes, empty results, and (added Dec 22) a seeded failure rate and cursor pagination. Seeded by default so a failing run can be replayed, and scriptable by tests (`delay`, `failNth`, `failWhere`, `empty`; bank §0.3). Where it runs is open decision O2.
- **Real APIs** (v2) through a local proxy (Vite dev server), so APIs that block browser calls still work.

## Attempts and history

- **Every rep saved** (v1, feature 6): problem, mode, final code, time, pass/fail, tests passed, overtime code, notes.
- **Snapshots** during Ascension trials (v2): every ~60 s and on every Run. Stored as diffs to keep size small (a 45-min run ≈ well under 1 MB).
- **Replay** (v2): step through snapshots after the run.
- Snapshots also feed the model's scoring (v3).
- Setting to prune old replays if storage ever matters.
- **No self-score.**

## AI (v3; Anthropic SDK, via the local server)

- **Model choice is a setting, not hard-coded.** Measure real latency per model before picking defaults (e.g. time to first token for the briefing chat).
- API key lives in `.env` on the local server. It never reaches the browser.
- **Hint ladder (Orbit only):** nudge → direction → points at the specific bug. Never code.
- **Review on submit (Ascension):**
  - Score against a rubric using snapshots, tests and time: correctness, edge cases, readability, data model, testing habits, time to first working slice.
  - The **optimal solution**: cleanest, most readable syntax, with the reasoning behind it.
  - Tips even when everything passes.
- **v4:** the ideal **problem-solving process** (step 1, step 2…), hidden until submission, then shown beside the user's own process as reconstructed from snapshots.

---

## Theme and trial

**Story:** Escape Velocity. In Orbit you train calmly around a quiet planet. In **Ascension** you stand trial before a cosmic council to save a solar system. Pass/fail. The council takes only the worthy.

**Rollout:** v1 brings the base look (mode styling, gold frame, a simple 3D starfield). v3 brings the full 3D scenes, the supernova, the Arbiter and the transitions.

**Orbit (practice)**
- Calm, beautiful 3D space (three.js): slow-drifting nebula, soft starfield, a quiet planet you orbit; cool blues and violets.
- Same cosmic world, lower stakes.

**Ascension (trial)**
- Feels like the most intense battle of your life.
- **Gold:** the editor frame, the timer and select details. Calm, readable editor and requirements inside it.
- **Background:** detailed 3D space (three.js), a star at the center growing unstable as time runs down.
- **Supernova** when time expires. The big moment; it has to look spectacular.
- **The Arbiter:** a 3D character (three.js) — wise, royal, powerful; gold matching the editor frame. Subtle idle animation while watching; a dramatic reaction on the verdict. Watches from the edge of the screen throughout. Delivers the verdict and the harsh review in character, still specific and useful.

**Background picks (Dec 17):** Orrery for Ascension · Ringed giant for the main menu · Moonrise for Orbit · Nebula drift for review (open decision O9).

**3D everything:** both modes' backgrounds, the star and supernova, the Arbiter, and the transitions between modes are 3D. The editor, requirements, console and tests stay flat and readable on top.

**Motion rule:** dramatic on the way in and on the verdict. During the rep, only slow ambient drift; the background nearly freezes while typing. Respect reduced-motion settings.

**Pressure features (simulate the real stressors; v4 unless noted)**
- Being watched: the Arbiter (v3), plus an always-on recording indicator.
- **Narration (optional toggle before starting):** audio recorded and transcribed; the transcript is judged harshly in review (silences, vague reasoning, unstated data model, untested assumptions).
- **Questions to the Arbiter:** weak or redundant questions cost time (~30 s); good clarifying questions (scope, edge cases, in/out) cost nothing or earn bonus time.
- **Briefing:** a short chat with the Arbiter before the clock starts. Keep latency low by streaming replies, caching the problem context, pre-written answers for common questions, and pausing the clock while a reply is generating. Test several models for speed before choosing.
- **Later:** mid-run redirects ("new intel: 10 lists, not 3").

---

## Stack

| From | Adds |
|---|---|
| **v0** | Vite + React + TypeScript (strict) · Tailwind for the app's own UI, with colour and font tokens in the Tailwind theme · Monaco (`@monaco-editor/react`) · sandboxed iframe runner with TS compiled in the browser (esbuild-wasm, per the spike) · Vitest, ESLint + Prettier · pnpm. No server and no database; drafts live in the browser. |
| **v1** | Local server: a small Node API (Hono, the harness default) for storage · SQLite (local file) · Zod, once data arrives at run time · three.js |
| **v2** | Vite dev-server proxy for real APIs |
| **v3** | Anthropic SDK (server-side only) |

**Dependencies.** Under the harness, each one is proposed with name, version, reason and the alternative considered, and Grant runs the install. Expected in v0, following the spike: Monaco, esbuild-wasm, React Testing Library (with `@testing-library/dom`) and user-event for the sandbox, `@sinonjs/fake-timers`, chai, Tailwind for the app's UI and for the preview. Zod waits for v1: v0's problems are TypeScript manifests the compiler already checks (decided Dec 19 in the `pad-run-ts` grill).

**Starting point from the spike** (`docs/runner-spike-notes.md`). Each dependency is still proposed under the harness rule.
- esbuild-wasm in the parent page bundles the user's files and the hidden test into one script.
- Each Run uses a fresh iframe (`sandbox="allow-scripts"`; `allow-forms` was added on Dec 26, `DECISIONS.md` D23). React, RTL, user-event, the fake clock and the test runner are pre-bundled and inlined into its `srcdoc`, so the iframe fetches nothing.
- Console output and test results return over `postMessage`. A 5-second timeout removes a stuck iframe.
- Hidden tests use a small hand-rolled `test()` with chai's `expect`, and `@sinonjs/fake-timers` behind `clock`.

**Known issues the spike found**, with the feature each belongs to:
- Runtime errors didn't point at the user's lines. Done in feature 1 (`pad-run-ts` ticket 14): the page maps each stack frame to `solution.ts` through the compiler's source map.
- Type errors pass silently, because esbuild only strips types. `typecheck` needs a separate checker (feature 2).
- Keyboard focus is blocked in the sandboxed iframe unless it has `allow="focus-without-user-activation"`. With that set, the iframe takes focus from the editor during a Run and must hand it back (feature 2).
- user-event hangs while the fake clock is installed unless a small shim is added (feature 2).
- User code can forge a "pass", since it shares the iframe with the test runner (open decision O11).
- Nothing stops user code calling the network. A CSP in `srcdoc` could close that.
- Only Chromium was checked.

**Still left for grilling:**
- ~~How Tailwind is loaded into the preview.~~ Settled Dec 26 in the `pad-react-preview` grill: the installed `tailwindcss` compiles the CSS in the page before the sandboxes start, and the same CSS goes to tests and preview. See `.scratch/pad-react-preview/spec.md` once written.
- ~~How problems are stored on disk.~~ Settled Dec 19 in the `pad-run-ts` grill: a folder per problem with real files and a TypeScript manifest. See `.scratch/pad-run-ts/spec.md`.
- ~~How the runner itself is tested.~~ Settled Dec 19 in the same grill: Vitest with a Node project and a headless-Chromium project.
- v1: the SQLite driver (a native build needs `pnpm approve-builds`), and how `pnpm dev` runs frontend and API together.

## Languages

- **v0–v3:** JavaScript and TypeScript, with React, CSS and Tailwind.
- **Node:** pure TypeScript backend logic (BE-1, BE-2) runs in the browser runner from v0. Real Node APIs (files, servers) need a second runner on the local server: later (open decision O8).
- **v4:** Python via Pyodide (in-browser).
- **Later:** SQL via sql.js, with the deferred SQL problems.
- **Maybe:** Java, Go, etc. via a local runner (Piston/Judge0 in Docker), only if a loop needs it.

---

## Confirmed decisions

Grant confirmed these, and the sections above already reflect them. The first four date from Dec 18; later ones carry their own date. They are candidates for `DECISIONS.md` entries.

| # | Decision |
|---|---|
| O1 | This file replaces SPEC.md. SPEC.md v0.2 is archived at `docs/archive/` during setup. In the harness, "spec" means `.scratch/<feature>/spec.md`. |
| O3 | A throwaway runner spike comes before feature 1: outside the repo, it runs one JSU-1 test and one STATE-1 test in a sandboxed iframe. **Done Dec 18:** see `docs/runner-spike-notes.md`. |
| O6 | The test output panel shows each hidden test's name, pass/fail and failing assertion. Never the test source. |
| O7 | v0 is frontend only. The server and SQLite arrive in v1 with `attempt-log`. |
| O13 | **Dec 22.** Problem content is agent-written and agent-reviewed, so Grant isn't spoiled by hidden tests or reference solutions. Machine checks gate it, fresh reviewer sessions judge the rest, and Grant merges content PRs without opening the files. JSU-1 is the accepted exception. See "How content is written". |
| O17 | **Dec 22.** A problem belongs to the Orbit pool or the Ascension pool, never both. Orbit is mostly short building blocks; Ascension is full problems, attempted cold. The same family can cross over, as different problems. See "Two pools". |
| O18 | **Dec 22.** Build order: features 1, 2 and 3, then `modes-timer` (5), the new `shape-items` (8), `attempt-log` (6), `pad-interview-mode` (4) and `base-theme` (7). The existing plan stands and is built to the same standard; things only moved. Feature numbers stay fixed as names. |
| O19 | **Dec 22.** Syntax themes follow the cosmic look and land with `base-theme`. VS Code themes are deferred, not cut. |
| O16 | **Dec 25.** Building blocks and warmups are one unit. A warmup becomes an Orbit building block with a block kind; the bank's warmups move across later, as content work. The manifest field lands in `pad-run-ts` ticket 22. |

## Open decisions

Each has a proposed answer. Grant confirms or changes it; the doc is then edited and the entry moves to the confirmed list.

| # | Question | Proposed answer | Why it's open |
|---|---|---|---|
| O2 | Where does the mock API run? | **Grant's lean (Dec 19):** real requests to a local mock server on another origin for everything, hidden tests included, if runs stay fast and never flake. The goal is to debug requests in Chrome's real Network panel with real CORS behaviour, including failures that hide a bad request. **Alternative:** a split, with hidden tests on an in-sandbox mock driven by the fake clock and manual runs on the real server. **Decide with a spike** in feature 3 that measures flakiness and run time. Either way, Orbit may explain an unmatched request; Ascension fails like a real browser. | Bank §0.3 says it runs on the shared fake clock and also same-origin through the local server. A fake clock can't delay a real server, and a sandboxed iframe isn't same-origin with it. The runner spike sketched the in-sandbox fetch shim (the earlier proposed answer). Feature 1 gives the sandbox a no-network Content Security Policy, so the real-server route also means allowing that one origin. |
| O4 | What does "one run per attempt" mean? | One trial per attempt, with unlimited Runs inside it. | v0.2 also takes a snapshot "on every Run", which only makes sense with many Runs. |
| O5 | Is interview mode one toggle or three switches, and what does Ascension force? | Three switches (autocomplete, highlighting, hover hints) plus an "interview mode" preset that turns all three off. Ascension forces autocomplete and hover hints off; highlighting stays the user's choice. | v0.2 describes it three ways (Goal 1, the mode table, the Editor section). |
| O8 | Is Node in early versions? | Pure TypeScript logic only. A real Node runner goes on the later list. | Grant said "maybe Node" on Dec 18. |
| O9 | Where do the Dec 17 backgrounds go? | v3, with the full scenes. v1's `base-theme` keeps the simple starfield. **Grant, Dec 19:** Nebula drift is the default background until the app has navigation; the other three picks come in after that. It lands with `base-theme` unless Grant pulls it forward as its own feature. | Still to settle: how the Orrery fits with the unstable star and supernova, and what the main menu and review screens are (v0.2 doesn't describe them). |
| O10 | When do warmups arrive? | v2, with the bank browser. **Dec 22:** building blocks arrive earlier, through the content route; see O16. | v0.2 doesn't mention warmups, and the `predict` check needs its own UI. |
| O11 | Does a pass need to be tamper-proof? | No, for now. This is a solo practice tool, so forging a pass only fools yourself. Revisit if results are ever shown to anyone else. | The spike found that user code can post its own "pass", because it shares the iframe with the test runner. |
| O12 | Does Ascension show hidden-test results on every Run, or only on Submit? | Not proposed yet. Decide in `modes-timer` (feature 5). | Raised Dec 19 in the `pad-run-ts` grill. The v0 pad shows results on every Run, which suits Orbit; a real interview may not show them at all. |
| O14 | Is an Ascension problem used once, or retried inside the same Window? | Used once, as part of an Ascension set. The rule "progress means getting further inside the same Window" then compares different problems of the same kind and Window, with the same coldness tag. Settle in the `modes-timer` grill. | The product rules, the modes table ("one trial per attempt", O4) and the timer rules were written when a problem could be retried. The pool design of Dec 22 uses each Ascension problem once. |
| O15 | How are no-code answers checked: a shape item, a data model said aloud, the time to the root cause of a planted bug? | Self-checked against a key shown after answering, with the time recorded. Model checking can replace it in v3. Settle in the `shape-items` grill. | These have no hidden tests, and the app has no AI before v3. Self-checking also sits beside the "No self-score" rule, which that grill must reconcile. |

## Open questions (carried from v0.2)

- ~~Seed problem list for v0.~~ Answered by the bank: JSU-1, STATE-1, SCHEMA-1, then APP-1, API-1, DBG-1.
- Rubric details for model scoring.
- How "stretch" tiers are defined per problem (later).
- Arbiter 3D model source: modeled in Blender, generated with a text-to-3D tool, or built from stylized geometry in code. Must match the editor's gold and stay light enough to animate smoothly.
- Performance budget: 3D must not stutter typing; pause or lower the frame rate during reps.
