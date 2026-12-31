## 2026-12-26

1. **S1 — Forms can't submit in either sandbox**
   - **Problem:** Chromium checks the sandbox's forms flag before it dispatches `submit`, so with only `allow-scripts` a React `onSubmit` never fires. That breaks SCHEMA-1, a seed `docs/product.md` assigns to this feature, and no made-up problem has a form, so every planned test would still pass.
   - **Change:** Decide whether both sandboxes gain `allow-forms`, record it as a change to D1, and add a made-up form submitted by click and by Enter, tested in both sandboxes. Also check that a form the user doesn't cancel sends nothing, since the policy has no `form-action`.
   - **Spec line:** "Each is a fresh iframe with `sandbox="allow-scripts"`, the runtime inlined in `srcdoc`, and the policy below."

   Verdict: accepted. The first ticket becomes a sandbox check, not only a placement check. It submits a made-up form by click and by Enter in both sandboxes. If `onSubmit` doesn't fire with only `allow-scripts`, both sandboxes gain `allow-forms` and the policy gains `form-action 'none'`, recorded as a change to D1 and D9 (D23). The same check proves an uncancelled form sends nothing and doesn't navigate. If `onSubmit` does fire, that is recorded and nothing changes.

2. **S2 — Nobody decided who mounts the entry file**
   - **Problem:** One line has the runtime calling `createRoot`, while another implies `main.tsx` mounts itself. If `main.tsx` calls `createRoot`, the runtime's `onUncaughtError` isn't attached and the render-error overlay can't fire. If it doesn't, the file format isn't the "normal file" promised.
   - **Change:** State what `main.tsx` must contain (its own `createRoot` call or an export), the mount element's id, whether `react-dom` must be an allowed import, whether the preview uses StrictMode, and how render errors are caught in that form.
   - **Spec lines:** "**Preview mode** mounts the preview bundle with `createRoot` and React 19's `onUncaughtError`" against "the entry file if the problem has one; otherwise a generated mount of the first file's default export".

   Verdict: accepted. `main.tsx` is a truly normal file: it calls `createRoot` itself on the element with the id `root`, which the preview runtime provides, and may use StrictMode. `react-dom/client` is importable on a `react-ts` problem. The runtime's own `react-dom/client` wraps `createRoot` to add its error handler and keeps any handler the file passes. A problem with no entry file keeps the generated mount. The wrapper was proven by running it.

3. **S2 — Both placements look set to fail the spec's own check, and there is no third option**
   - **Problem:** An observer with no `root` uses the top-level page's viewport, even from inside a cross-origin iframe. Off-screen it would never intersect, and a 1280×800 frame in a 1,182 px window is clipped, so entries can't be "the same at every size".
   - **Change:** Name a third placement (for example, scaled to fit the window) or limit tests to observers with an explicit `root`, and say what happens to later tickets if every placement fails. The placement check must cover an observer with no `root`.
   - **Spec line:** "It is drawn off-screen; if that fails, in view but invisible".

   Verdict: accepted. A third placement is added: in view, invisible, ignoring pointer input, and scaled to fit the window. The check covers an observer with no `root` at several window sizes, 1,182 px wide included. If every placement fails, the ticket stops and reports before anything builds on it. Also, a Run whose tab is hidden during the tests gets a notice like the focus-left one.

4. **S2 — The preview's own failures have no event or pane state**
   - **Problem:** The test sandbox never loads the entry file, so a `main.tsx` that throws while loading, or a preview sandbox that never comes alive, matches no reason in the event table. The pane would be blank or stuck on "Starting the preview…".
   - **Change:** Add "preview load error" and "preview did not start" with pane text, give the preview a start limit, and say that watchdog pings begin at "preview started".
   - **Spec line:** "preview not started | reason: compile error, load error, stopped while loading, did not start | The test sandbox never said "loaded"."

   Verdict: accepted as written: "preview load error" and "preview did not start" with pane text, a start limit for the preview, and watchdog pings beginning at "preview started".

5. **S2 — A missing or misnamed type export gives no usable reason**
   - **Problem:** The hidden type test imports the user's types at the top of the file, so forgetting one `export` is an error outside every block (TypeScript 6.0.3 reports 2459 or 2305). The user sees only "Type tests did not load", on the most likely mistake in a data-model block.
   - **Change:** Add a type version of the missing-export rule that names the missing type against the user's file, as "No export named X." does at runtime, and test it with MADE-UP-TYPES-1.
   - **Spec line:** "**Type tests did not load:** a failed row when the hidden type test has a type error outside every block. The block rows are then shown as not run. Never quotes the file."

   Verdict: accepted. The type version of the missing-export rule names the missing type against the user's file, in the runtime rule's words, and is tested with MADE-UP-TYPES-1.

6. **S2 — The type checker's compiler options are never stated**
   - **Problem:** D18 claims "the pad and the gate agree" because they share a compiler, but the options decide the result. `tsconfig.app.json` sets `noUnusedLocals` and `noUnusedParameters`, so an unused variable would fail "Types check" under one reading and pass under another.
   - **Change:** List the options for the checker and Monaco, including strictness and the unused-code rules, and say how they stay matched to `pnpm typecheck`. Name `csstype` among the type libraries too, because `@types/react` imports it and it isn't a direct dependency.
   - **Spec line:** "running the repo's TypeScript 6.0.3 through a small hand-written host."

   Verdict: accepted. The checker is strict, but unused locals and parameters don't fail "Types check". The options live in one place, used by the Worker, by Monaco where it has the same option, and by the content skill's machine check. The spec lists them and names `csstype` among the type libraries.

7. **S3 — An added `App.ts` can take over `App.tsx`**
   - **Problem:** The name rule accepts `App.ts` beside `App.tsx`, and `./App` then matches both. TypeScript picks `App.ts` (checked), the compiler's choice is unstated, and the hidden test's `./App` could reach the added file, which the spec says can't happen.
   - **Change:** Refuse an added `.ts` or `.tsx` whose name without extension matches another script file, and add that case, plus `.d.ts` names, to the file-rules tests.
   - **Spec line:** "unique against every other file ignoring case".

   Verdict: accepted as written, including `.d.ts` names.

8. **S3 — The test sandbox can take focus again after the tests end**
   - **Problem:** After "tests done" the sandbox lives until the cutoff with the last component still mounted and focus still allowed. A late timer that calls `focus()` would pull the user out of the editor and drop their typing, with no shield, notice or handback, and in a Debug Run this lasts until the Run is discarded.
   - **Change:** Say how focus is refused or returned after "tests done", and what "where it was before the Run" means when Cmd+Enter restarts a Run while the tests hold focus.
   - **Spec line:** "**The tests keep focus** until they end, are cut off or are stopped. Then focus returns to where it was before the Run".

   Verdict: accepted. After "tests done" the test sandbox can no longer take focus, in an ordinary Run and a Debug Run; the spec says how. When Cmd+Enter restarts a Run while the tests hold focus, the first remembered place is kept until focus is actually handed back.

5 more dropped: S3, S3, S3, S3, S3.

## 2026-12-30

1. **S1 — A types-only problem has no defined Run**
   - **Problem:** Data-model blocks are a named goal, and the bank gives them only "The exported types the solver writes; hidden type tests" (`docs/question-bank.md` §0.1). The spec still assumes a runtime hidden test: with none, the plan is empty, and a test that imports only types drops the user's file from the build, so even a syntax error compiles (Run, esbuild-wasm 0.28.2). MADE-UP-TYPES-1 has runtime tests, so no planned test would catch this.
   - **Change:** Say whether a runtime hidden test is optional, what the rows, label and status show with zero runtime tests, how a syntax error is reported, and how the wrong solutions' list names the type rows each one fails. Add a types-only made-up problem.
   - **Spec lines 15 and 198:** "so no data-model block can be built yet" / "each wrong solution's name, the files it changes and the hidden tests it fails"

   Verdict: accepted. Every problem keeps a runtime hidden test; a types-only one has a single test, "Your file loads". Checked by running: a type-only import compiled a file with a syntax error, and `import './solution'` caught it. Ticket 30.

2. **S2 — Nothing says what happens to a type check still running when its Run ends**
   - **Problem:** The Worker outlives a discarded Run. A slow check can therefore hold up the next Run's check until it falsely reads "took longer than 10 s", and after Stop the rows can stay on "checking…" forever, against story 69.
   - **Change:** Decide what a new Run, Stop and Reset each do to a running check (end the Worker, or drop its result), when the 10 s starts (queueing and first load included), what pending rows read after Stop, and whether type rows appear when the code didn't compile.
   - **Spec line 259:** "The type checker's Worker stays (see "Type checker")."

   Verdict: accepted. A check ends with its Run. After Stop its rows say so. No type rows when the code doesn't compile. Ticket 30.

3. **S2 — Buttons that must keep working can take focus from the tests**
   - **Problem:** Story 60 keeps every button live during a Run, but clicking an error location "focuses the editor", and Reset opens a modal dialog that takes focus (`showModal()` in `src/pad/ResetButton.tsx`). Either one blurs the tests and can change a result, against story 58; cancelling `mousedown` stops neither, and the tests only click Run and a bottom-panel tab.
   - **Change:** List what each focus-moving control does while the tests hold focus (Reset, error locations, New file, Delete, editor tabs), say whether the shield covers the editor's header and tabs, and add a real-input test for Reset and for a location click.
   - **Spec line 114:** "I want every button and tab on show to keep working during a Run"

   Verdict: accepted. In an ordinary React Run, Reset, New file, Delete and error locations are ignored with a busy cursor from the start of the Run until its tests end, and a dialog already open is closed. Story 60 says so. Tickets 44 and 48.

4. **S2 — "One stylesheet" doesn't say whose imports count**
   - **Problem:** The test sandbox never loads the entry file, so CSS imported only by `main.tsx` (where a normal project puts its global stylesheet) either misses the tests, breaking story 71, or needs a combined import order the spec never defines. The planned tests only cover `App.css` imported by `App.tsx`.
   - **Change:** State whether both sandboxes get identical CSS, which file's import order wins, and whether CSS reachable only from the entry file reaches the tests. Add that case to seam 1.
   - **Spec line 309:** "CSS files imported by user code are bundled into one stylesheet, in import order."

   Verdict: accepted. One stylesheet for both sandboxes, from the entry file's imports first. Ticket 46.

5. **S2 — Type rows will quote the hidden type test**
   - **Problem:** Story 67 says rows never quote a hidden file, but the decision shows TypeScript's own text, which repeats hidden names and values. Run on 6.0.3, invented hidden blocks gave "'columnId' does not exist in type 'Card'" and "Type '"failed"' is not assignable to type '"idle" | "done"'". The planned test only checks for positions and lines, so it would pass.
   - **Question for the human:** show only the block's name (plus an optional author-written message), or accept the leak and reword story 67?
   - **Spec lines 482–483:** "Its messages give the diagnostic text and never a position or a line from the hidden file."

   Verdict: accepted. The human's choice: the block's name and an optional hint from the author, never TypeScript's text. Checked by running. Ticket 30.

6. **S2 — Cmd+Enter from inside the Preview leaves nowhere to return focus**
   - **Problem:** The remembered element is then the old Preview's iframe, which the same keypress removes, and the new Preview can't take focus. The handback has no valid target, and the only planned test checks that a Run starts, not where focus ends up.
   - **Change:** Name the fallback (for example the editor, or the last place focused outside the Preview) and assert it in that test.
   - **Spec lines 522–523:** "the page remembers the focused element when a Run starts, and keeps that first place until focus is actually handed back"

   Verdict: accepted. Focus moves to the editor as the Run starts. Ticket 38.

7. **S2 — Correct React solutions can log false errors in the user's Console**
   - **Problem:** With the act flag on, React 19.3.1 calls `console.error` with "An update to %s inside a test was not wrapped in act(...)" for any state update outside `act`. That includes an `IntersectionObserver` callback during `frames(n)` or a timer fired by a plain clock tick, and the pad would show it and count it in the Console label. No Testing Decision checks that a passing reference logs no errors.
   - **Change:** Decide whether `frames(n)` and the clock's ticks run inside `act`, or turn the flag off while waiting as React Testing Library's own async wrapper does. Add a runner test that each React reference solution emits no error-level console event.
   - **Spec lines 409–410:** "sets React's act environment flag for the tests"

   Verdict: accepted. Clock ticks run inside `act`, `frames(n)` waits with the flag off, and a test shows correct solutions log no errors. Tickets 34 and 42.

8. **S2 — Reset changes the Preview pane but not the Run**
   - **Problem:** Reset isn't among the things that discard a Run, and the status table has no row for it. The pane would say "Press Run…" while the app is still alive and logging and the status still reads "Preview live: press Stop to end it."
   - **Change:** Say whether Reset discards the current Run, during its tests as well as after, and what the status, Stop, Test output and Console then show. Test Reset with a live Preview.
   - **Spec lines 715 and 402:** "The Preview goes back to "Press Run to see the preview."" / "by the next Run (as it starts, before its compile), Stop or the pad going away"

   Verdict: accepted. Reset discards the Run and clears its results. Ticket 36.

6 more dropped: all S3.
