# Escape Velocity — Spec (draft v0.2, Dec 15 2026)

A local, CoderPad-style practice app for coding interview reps, with a cosmic theme. Train in **Orbit**, then face the **Ascension** trial: make the pressure of a real interview feel small through reps.

Status: **spec only, no code yet.** Phases at the bottom.

---

## Goals

1. **Practise in real interview conditions.** A CoderPad-like editor with switches to turn off autocomplete, highlighting and AI.
2. **Measure real progress.** Every rep is logged, so times and completion trend over time instead of being guessed.
3. **Get feedback without the tool doing the work.** Hints never write code. Review comes after submission.
4. **Be a public portfolio piece.** Clean, documented, explainable end to end in an interview.

## Non-goals (for now)

- Hosting it online or multi-user accounts. It runs on one machine.
- An AI that writes, completes or fixes code for the user. Ever.

---

## Two modes

| | Orbit (practice) | Ascension (trial) |
|---|---|---|
| Purpose | Learning | Proving it under interview conditions |
| Timer | Optional stopwatch, off by default | Fixed countdown from the problem's expected time |
| Hints | Available (small, never code) | Locked |
| Editor | Autocomplete on or off, user's choice | Interview mode: no autocomplete, no AI |
| Retries | Free | One run per attempt |
| Scoring | None required | Model-scored after submit |
| Log | Orbit log | Ascension log |

A third log type ("study": reading, walkthroughs, review) can be added later. Time per log type is tracked separately.

---

## Timer rules

- **Practice:** stopwatch, one click to turn on. Records time, no pressure.
- **Ascension:** countdown from the problem's **expected time**.
  - Expected time is a rough estimate per problem, tuned by hand as problems get tested.
  - The timer **never changes automatically.** Only the user can edit it.
  - Progress = getting **further** within the same window, not a shorter window.
- **On expiry:** a **Continue** button. Anything written after it is logged as **overtime**: saved, visible in review, but it doesn't count toward that run's result.

## How an Ascension trial is judged

**v0–v1: pass/fail.** A trial passes when core requirements are met **and** tests pass inside the window. Anything after Continue is overtime and can't pass the trial.

**Later: tiers.** Core → Tests → Stretch features (extras to keep going if time remains), with the result recording the highest tier reached in time. Deferred to keep v0/v1 small.

---

## Question bank

- Each problem: prompt, starter code, core requirements, tests, expected time, tags (e.g. `typeahead`, `two-pointers`, `forms`, `async`), and type (practical, DSA, debugging, API).
- **Shuffle:** random problem, optionally filtered by tag, type or set.
- **Problem sets:** curated groups of related problems (e.g. "UI state", "async patterns", "binary search family").
- **Pick directly** from a set or the full bank.
- Interleaved shuffles support the mixed-practice finding from the research.

---

## Editor

- Monaco (the VS Code editor) with TypeScript type checking.
- Settings: theme, font, size, tab size, word wrap, minimap, keybindings (Vim later).
- **Interview-mode toggle:** autocomplete, highlighting and hover hints off.
- React/TSX preview pane for UI problems.

## Run, tests and console

- **Run** executes JS/TS in a sandbox.
- **Console that just works:** `console.log` prints objects and arrays expanded and readable; errors show the line number; one-click clear.
- **Tests panel:** per-test pass/fail with the failing assertion shown.

## APIs

- **Mock API** built in: realistic data, adjustable latency, random failures, wrong status codes, empty results.
- **Real APIs** through a local proxy (Vite dev server), so APIs that block browser calls still work.

---

## Attempts and history

- Every rep saved: problem, mode, final code, time, pass/fail, tests passed, overtime code, notes.
- **Snapshots** during Ascension trials: every ~60 s and on every Run. Stored as diffs to keep size small (a 45-min run ≈ well under 1 MB).
- **Replay:** step through snapshots after the run.
- Snapshots also feed the model's scoring.
- Setting to prune old replays if storage ever matters.
- **No self-score.**

## AI (Anthropic SDK, via the local server)

- **Model choice is a setting, not hard-coded.** Measure real latency per model before picking defaults (e.g. time to first token for the briefing chat).

- API key lives in `.env` on the local server. It never reaches the browser.
- **Hint ladder (Orbit only):** nudge → direction → points at the specific bug. Never code.
- **Review on submit (Ascension):**
  - Score against a rubric using snapshots, tests and time: correctness, edge cases, readability, data model, testing habits, time to first working slice.
  - The **optimal solution**: cleanest, most readable syntax, with the reasoning behind it.
  - Tips even when everything passes.
- **Later:** the ideal **problem-solving process** (step 1, step 2…), hidden until submission, then shown beside the user's own process as reconstructed from snapshots.

---

## Theme and trial

**Story:** Escape Velocity. In Orbit you train calmly around a quiet planet. In **Ascension** you stand trial before a cosmic council to save a solar system. Pass/fail. The council takes only the worthy.

**Orbit (practice)**
- Calm, beautiful 3D space (three.js): slow-drifting nebula, soft starfield, a quiet planet you orbit; cool blues and violets.
- Same cosmic world, lower stakes.

**Ascension (trial)**
- Feels like the most intense battle of your life.
- **Gold:** the editor frame, the timer and select details. Calm, readable editor and requirements inside it.
- **Background:** detailed 3D space (three.js), a star at the center growing unstable as time runs down.
- **Supernova** when time expires. The big moment; it has to look spectacular.
- **The Arbiter:** a 3D character (three.js) — wise, royal, powerful; gold matching the editor frame. Subtle idle animation while watching; a dramatic reaction on the verdict. Watches from the edge of the screen throughout. Delivers the verdict and the harsh review in character, still specific and useful.

**3D everything:** both modes' backgrounds, the star and supernova, the Arbiter, and the transitions between modes are 3D. The editor, requirements, console and tests stay flat and readable on top.

**Motion rule:** dramatic on the way in and on the verdict. During the rep, only slow ambient drift; the background nearly freezes while typing. Respect reduced-motion settings.

**Pressure features (simulate the real stressors)**
- Being watched: the Arbiter, plus an always-on recording indicator.
- **Narration (optional toggle before starting):** audio recorded and transcribed; the transcript is judged harshly in review (silences, vague reasoning, unstated data model, untested assumptions).
- **Questions to the Arbiter:** weak or redundant questions cost time (~30 s); good clarifying questions (scope, edge cases, in/out) cost nothing or earn bonus time.
- **Briefing:** a short chat with the Arbiter before the clock starts. Keep latency low by streaming replies, caching the problem context, pre-written answers for common questions, and pausing the clock while a reply is generating. Test several models for speed before choosing.
- **Later:** mid-run redirects ("new intel: 10 lists, not 3").

---

## Stack (proposed)

- Vite + React + TypeScript
- Monaco (`@monaco-editor/react`)
- Sandboxed iframe runner; TS transpiled in the browser
- Local server: Vite dev server proxy + a small Node API for storage and AI calls
- Storage: SQLite (local file)
- Anthropic SDK (server-side only)

## Languages

- **v0–v2:** JavaScript and TypeScript.
- **Later:** Python via Pyodide (in-browser).
- **Maybe:** Java, Go, etc. via a local runner (Piston/Judge0 in Docker), only if a loop needs it.

---

## Phases

| Phase | Scope |
|---|---|
| **v0** | Editor, interview-mode toggle, run + console, tests panel, a few seed problems, Orbit stopwatch, Ascension countdown with Continue/overtime (pass/fail), mock API, base cosmic theme (Orbit + Ascension styling, gold frame, a simple 3D starfield) |
| **v1** | Attempt history (Orbit and Ascension logs), snapshots + replay, question bank with tags, sets and shuffle, real-API proxy, settings, basic Arbiter verdict screen |
| **v2** | AI hint ladder, model review and scoring on submit, optimal solution; full 3D scenes for both modes, the supernova, the 3D Arbiter, 3D mode transitions |
| **v3** | Narration recording + review, Arbiter questions with time cost/bonus, briefing chat (model speed tests first), process steps (hidden until submit), study log, Python |
| **Later** | Tiers (Core → Tests → Stretch), mid-run redirects, other languages |

## Open questions

- Seed problem list for v0 (typeahead first, per the research).
- Rubric details for model scoring.
- How "stretch" tiers are defined per problem (later).
- Arbiter 3D model source: modeled in Blender, generated with a text-to-3D tool, or built from stylized geometry in code. Must match the editor's gold and stay light enough to animate smoothly.
- Performance budget: 3D must not stutter typing; pause or lower the frame rate during reps.
