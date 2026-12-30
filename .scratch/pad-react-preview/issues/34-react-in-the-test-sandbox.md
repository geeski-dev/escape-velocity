# 34: React in the test sandbox

**What to build:** A React problem's hidden tests render the user's components in a real browser and use them as a person would: clicking, typing, tabbing and submitting a form.

**Blocked by:** 24 (Sandbox check: placement, forms and 20 Runs); 28 (Made-up problems open at `/made-up`); 49 (Draw the test sandbox for real)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (first parallel wave; changes `vite.config.ts`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Compiler; Runtimes; The test API; Config changes; D20. User stories: 52 to 54, 78, 85. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*Runtime and compiler*

- [ ] A second sandbox runtime, the **React runtime**, holds React's development build, react-dom, React Testing Library and user-event. The problem's stack picks it. `ts` problems keep the plain runtime.
- [ ] The React runtime hides every scrollbar in the test sandbox, as the plain one does (D25), and a test says so.
- [ ] **Config (`vite.config.ts`), approved by the human on 2026-12-30, so don't ask:** Vite builds the second runtime beside the plain one.
- [ ] `.tsx` files compile with React's automatic JSX runtime. `react` and `react-dom` resolve when the problem allows them.
- [ ] The missing-export rule marks packages as external in its exports-only build: a missing export in a file that imports `react` is still reported as that. It also reads a hidden test that holds JSX.

*Test API*

- [ ] `pad:test` gives `react-ts` problems `render` (always in StrictMode), `screen`, `within`, `act` and `user`, a user-event instance set up for each test.
- [ ] When the problem requires `clock`, `user` advances the fake clock and never hangs. React Testing Library's `cleanup` runs before each test.

*Proof*

- [ ] **MADE-UP-REACT-1** opens at `/made-up/MADE-UP-REACT-1`, with several `.tsx` files. Its cases cover props, typing and Tab, typing with the clock installed, a StrictMode double mount, and a form.
- [ ] Its reference solution passes, and each wrong solution fails exactly the tests listed for it.
- [ ] **The React form test for the test sandbox is kept here:** `onSubmit` fires by click and by Enter through user-event. Ticket 24 already settled the sandbox attribute and the policy, so neither changes here.
- [ ] JSU-1 and MADE-UP-TYPES-1 give the same results as before.
- [x] D20 is committed (approved by the human, 2026-12-30).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Before this ticket starts, `/red-team` runs on the spec once more** (decided by the human, Dec 26 2026, after PR #27's review). The change to start the Preview after the tests added requirements the first pass never saw: the wait for an unhandled rejection before "tests done" (ticket 43), when Reload shows, ticket 40's Reload test, user story 92 and the "Tests finished" status. If it hasn't run, stop and ask the human.
- **Build ticket 43 soon after this one,** and before ticket 36, not at its place in the numbering. Until it lands, every React Run whose tests focus something leaves keyboard focus in the hidden sandbox, and the user has to click back into the editor.
- The spike notes (`docs/runner-spike-notes.md`, "How React, RTL and user-event got into the iframe" and "What broke along the way") hold the clock shim, the act flag and where the runtime's script has to sit.
- MADE-UP-REACT-1 grows later: its entry file in ticket 36, `rng` in ticket 42, its CSS file in ticket 46.
