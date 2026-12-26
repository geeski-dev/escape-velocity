# 24: Sandbox check: placement, forms and 20 Runs

**What to build:** The test sandbox is drawn where focus, layout, animation frames and `IntersectionObserver` are all real, and forms work in it. Both are settled by running them, before anything else in this feature builds on them. The user sees no change in the pad.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Sandboxes; Dependencies; D14, D22 and D23; Testing Decisions (Placement, Forms). User stories: 56, 82 to 85. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

*Before the build*

- [ ] **The human has run this, once, for the whole feature:**

  ```sh
  pnpm add @testing-library/react@16.3.3 @testing-library/dom@10.4.2 @testing-library/user-event@14.6.15 react-resizable-panels@4.28.1
  ```

  If the four are not in `package.json`, stop and ask for it. No later ticket needs an install. The change to `package.json` and the lockfile is a commit of its own.
- [ ] The suite's time is recorded before any change, as the median of three quiet runs.

*Placement*

- [ ] The test sandbox is drawn at a fixed 1280×800 and hidden from the user, in place of `display: none`, for every problem.
- [ ] A Run knows its problem's stack. A `react-ts` problem's test sandbox has `allow="focus-without-user-activation"`. A `ts` problem's has no `allow` attribute, as today.
- [ ] The three placements are tried in the spec's order: off-screen; in view but invisible; in view, invisible and scaled to fit the window. The first that passes everything below is used.
- [ ] Runner tests, kept so the result stays checked, show that a made-up hidden test sees:
  - a focused element after `focus()`, and a trusted focus event from it;
  - a non-zero layout box at the fixed size;
  - `requestAnimationFrame` firing with the clock off;
  - an `IntersectionObserver` entry after a real scroll, with an explicit `root` and with none.
- [ ] The same tests run with the browser window at 1280×800, 1,182×800 and one size smaller than both. The layout box and the observer's entries are the same at each.
- [ ] **If every placement fails, stop and tell the human.** Nothing else in this feature is built until they answer.

*Forms*

- [ ] A throwaway React form whose `onSubmit` cancels the submit is submitted by click and by Enter in both kinds of sandbox: through user-event where the tests run, by real input where the Preview will. The result is written in this ticket's Notes and in the spec's "Sandboxes" section. The throwaway code is not committed.
- [ ] **If `onSubmit` doesn't fire with only `allow-scripts`, this ticket makes the change itself:** the sandbox becomes `allow-scripts allow-forms`, the policy gains `form-action 'none'`, and D23 is filled in and committed once the human approves it. It is made in the one place every sandbox is built from, so tickets 34 and 36 inherit it.
- [ ] If it does fire, D23 is dropped from the spec and nothing else changes.
- [ ] A runner test with a plain DOM form, no React, is kept either way: its `submit` handler runs by click and by Enter in the test sandbox.
- [ ] A second runner test is kept: a form nobody cancels, pointed at a URL the test watches, sends no request, and the sandbox still answers afterwards from the same document.

*20 Runs in 20 s*

- [ ] 20 Runs are made in 20 s with the trace tools, with two sandboxes per Run, because the Preview will add the second. Start times and renderer counts are recorded in Notes and held against D11's revisit line (a healthy sandbox taking over 1 s).
- [ ] If they cross that line, stop and tell the human.

*Docs*

- [ ] D14 (placement) is filled in from what was run, and D22 (suite time) is added as drafted. The human approves both before they are committed.
- [ ] `GLOSSARY.md` gains "Test sandbox".
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **Built first, before ticket 23.** It is the one ticket that can change the plan.
- React isn't in the sandbox runtime yet, and the preview sandbox doesn't exist. That is why the React form here is a throwaway: ticket 34 keeps the React form test for the test sandbox, and ticket 36 the one for the Preview.
- The trace tools are in `docs/private/trace-tools/` (git-ignored, with a README). The bug bash's `docs/private/bug-bash-out/starts-pad.mjs` already times sandbox starts in the pad and is a starting point. Until ticket 23 lands, the pad still opens JSU-1 at the root URL, as those scripts expect.
