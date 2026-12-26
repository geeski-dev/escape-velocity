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
