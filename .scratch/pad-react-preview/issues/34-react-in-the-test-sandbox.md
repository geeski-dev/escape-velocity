# 34: React in the test sandbox

**What to build:** A React problem's hidden tests render the user's components in a real browser and use them as a person would: clicking, typing, tabbing and submitting a form.

**Blocked by:** 24 (Sandbox check: placement, forms and 20 Runs); 28 (Made-up problems open at `/made-up`); 49 (Draw the test sandbox for real)

**Status:** done

**Runs:** cloud

**Merge:** human (first parallel wave; changes `vite.config.ts`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Compiler; Runtimes; The test API; Config changes; D20. User stories: 52 to 54, 78, 85. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*Runtime and compiler*

- [x] A second sandbox runtime, the **React runtime**, holds React's development build, react-dom, React Testing Library and user-event. The problem's stack picks it. `ts` problems keep the plain runtime.
- [x] The React runtime hides every scrollbar in the test sandbox, as the plain one does (D25), and a test says so.
- [x] **Config (`vite.config.ts`), approved by the human on 2026-12-30, so don't ask:** Vite builds the second runtime beside the plain one.
- [x] `.tsx` files compile with React's automatic JSX runtime. `react` and `react-dom` resolve when the problem allows them.
- [x] The missing-export rule marks packages as external in its exports-only build: a missing export in a file that imports `react` is still reported as that. It also reads a hidden test that holds JSX.

*Test API*

- [x] `pad:test` gives `react-ts` problems `render` (always in StrictMode), `screen`, `within`, `act` and `user`, a user-event instance set up for each test.
- [x] When the problem requires `clock`, `user` advances the fake clock and never hangs. React Testing Library's `cleanup` runs before each test.

*Proof*

- [x] **MADE-UP-REACT-1** opens at `/made-up/MADE-UP-REACT-1`, with several `.tsx` files. Its cases cover props, typing and Tab, typing with the clock installed, a StrictMode double mount, and a form.
- [x] Its reference solution passes, and each wrong solution fails exactly the tests listed for it.
- [x] **The React form test for the test sandbox is kept here:** `onSubmit` fires by click and by Enter through user-event. Ticket 24 already settled the sandbox attribute and the policy, so neither changes here.
- [x] JSU-1 and MADE-UP-TYPES-1 give the same results as before.
- [x] D20 is committed (approved by the human, 2026-12-30).
- [x] The clock's ticks run inside `act`, so a state update from a timer logs no `act` warning. A runner test shows MADE-UP-REACT-1's reference solution emits no error-level console event.
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **The second `/red-team` pass is done** (Dec 30 2026). All eight findings were accepted, and the spec and the tickets have the changes. Nothing is left to wait for.
- **Build ticket 43 soon after this one,** and before ticket 36, not at its place in the numbering. Until it lands, every React Run whose tests focus something leaves keyboard focus in the hidden sandbox, and the user has to click back into the editor.
- The spike notes (`docs/runner-spike-notes.md`, "How React, RTL and user-event got into the iframe" and "What broke along the way") hold the clock shim, the act flag and where the runtime's script has to sit.
- MADE-UP-REACT-1 grows later: its entry file in ticket 36, `rng` in ticket 42, its CSS file in ticket 46.
- **Suite time (a cloud VM, so only the 5 s rule applies):** 41.99 s before (49.60, 41.99, 40.94; 752 tests), 46.51 s after (46.59, 46.51, 45.76; 783 tests). It adds 4.52 s, close to the limit. Light file reads ran beside the first "before" run. The 45 s and 60 s limits are for the human's Mac, and weren't measured.
- **A focus trap in the suite, found and fixed here.** MADE-UP-REACT-1's tests failed now and then: typing reached the text box, but React never heard it.
  - Cause: "is not a stop for the user's Tab key" (`runner.testSandbox.browser.test.ts`) presses a real Tab, which moves focus out of the page to the browser's own controls. In every later file in that page, `focus()` in a sandbox sends no event, and user-event needs that event to prepare a text box. It fails every time when the two files share a page in that order.
  - Fix: `trackRuns` sends `Page.bringToFront` before a file's first Run. A first try, `window.focus()`, was not enough and is gone.
  - Probably also why ticket 49's 480 focus checks failed in files that ran second in a page. That is a guess: it wasn't re-run.
  - The app has the same limit when its window isn't in front. Ticket 45's notice covers it.
- **Decided while building:**
  - The two runtimes share `sandbox/runtime.ts`. `plainRuntime.ts` and `reactRuntime.ts` are the entries, so a `ts` problem never loads React.
  - Vite builds both runtimes with `NODE_ENV` set to `development`, in a production build of the app too. D20 needs React's development build, because no other has `act`.
  - Both runtimes remove their own `<script>` first, as the spike did. Without that, `document.body.textContent` holds the runtime's source.
  - `render` takes no options, so a hidden test can't turn StrictMode off.
  - With the clock, `user` needs both of the spike's shims: `advanceTimers`, and a global `jest` that is there only while a test runs. Each was taken out in turn, and the tests failed.
  - React shows what a move of the clock changed only when the move ends. An effect that starts the next timer needs a move of its own: tick three times by a second, not once by three. `testApiModule.d.ts` says so for whoever writes hidden tests.
  - React's `act` warning is on only while the tests run, so a late timer logs nothing about a finished test.
  - `react-dom/client` can't be imported by a user's file yet. That is ticket 36's.
- **Known limit, waiting on ticket 35:** the editor doesn't have React's types yet, so it probably marks errors in the `.tsx` files that aren't real. Not checked by eye. Run isn't affected.
- **Merged with ticket 32** (PR 54, which landed during this ticket), with no conflicts. The full suite, lint and typecheck pass on the two together: 801 tests, 49.81 s, one run. The times above are from before that merge.
- **Not checked:** whether MADE-UP-REACT-1 resembles a sprint block. That content is private. Nothing in the question bank resembles it. The real-window focus check in the bug bash ("Focus") asks to be run again before this ticket: it needs a hand on a mouse, so it is still open.
- **Existing tests changed:** none of their assertions. Two test files now import `results` and `consoleTexts` from `testHelpers.ts`, and `App.browser.test.tsx`'s `mountApp` takes the made-up problems as an option.
- **Code review findings, decided by the agent:**
  - Fixed: no test opened MADE-UP-REACT-1 at its URL.
  - Fixed: nothing tested a component that throws as it is unmounted. The next test fails, and the Run goes on.
  - Fixed: a test said "however the clock is moved" but left out `runToFrame` and `runMicrotasks`. They have a test now.
  - Fixed: `user` outlived its test. It now goes when the test ends, as its error message says.
  - Fixed: the note on chained timers was only in an internal comment.
  - Fixed: the manifest said Enter works in either text box, and only one was tested. Three `expect`s had no message.
  - Fixed: two comments that weren't quite true, on the clock's methods and on `stack`. `withoutTypes` is now `asJavaScript`, because it turns JSX into calls too.
  - Fixed: two test helpers written out in several files are now in `testHelpers.ts`.
  - Skipped: a false "No export named X" when a file holds `export * from 'react'` and the hidden test imports a React name from that file. No contract asks for that. Not reproduced.
  - Skipped: one record per stack in place of four `react-ts` checks. They are one line each, in different modules.
  - Skipped: a shared helper for the problems' browser tests. It would rewrite JSU-1's tests. Three problems have the same shape now, so it is worth a ticket.
  - Skipped: `REACT_PACKAGE_PATHS` and `REACT_RUNTIME_PACKAGES` as one list. One holds what can be imported, the other what a `ts` problem may not allow.
  - Skipped: a clearer name for `virtual:sandbox-runtime`. It would touch a test and a protected file for a name.
  - Skipped: `Lesson` as `TeachForm`'s argument. A wrong solution's file can't import a file it doesn't change (ticket 28).
  - Skipped: glossary entries for "plain runtime" and "React runtime". They are code names with a comment where they are defined. Noted for `/domain-modeling`.
