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

**Results** (Dec 26 2026; Playwright's Chromium 161.0.8219.4, and Chrome 159.0.8154.113 where named):

- **Placement: the third, in view, invisible and scaled to fit the window.** Each was run in a bare page at 1280×800, 1,182×800, 900×600 and 1700×1000:

  | Placement | Focus, layout | Animation frames | Observer with a root | Observer with no root |
  |---|---|---|---|---|
  | `display: none` (before) | none | never | never | never |
  | 1. Off-screen | work | **never** | **no entry after a scroll** | **no entry after a scroll** |
  | 2. In view, invisible | work | work | works | **51% in view at 1,182 px; no entry at 900 px** |
  | 3. In view, invisible, scaled | work | work | works | works, the same at all four sizes |

- **A start-up race, found on the way.** In a fresh page the sandbox's script could run while its window was still 0×0, and `focus()` then did nothing: 12 of 20 starts, for up to 12 ms. The runner now asks for the iframe's box right after adding it, which makes the page lay it out at once: 0 of 80 starts were unsized, and 0 of 3 in a hidden tab, where the size otherwise came late or not at all. No kept test catches it reliably if it is undone: in the suite's already-warm page the race rarely shows (the form's Enter test failed in 1 of 12 runs without it).
- **Out of the user's way.** Drawing the sandbox made it a stop for the Tab key, so it has `tabindex="-1"`, and a test for it. It also has `aria-hidden`, and it ignores the pointer: a mounted-pad test clicks the editor and Clear, with real input, while it is drawn over the whole window.
- **Forms: `onSubmit` doesn't fire with only `allow-scripts`,** so D23 stands. A throwaway React 19 form in StrictMode (test sandbox) and without it (Preview's kind):

  | Sandbox and policy | Test sandbox, user-event | Preview's kind, real input | A form nobody cancels |
  |---|---|---|---|
  | `allow-scripts` | click no, Enter no | click no, Enter no | nothing sent |
  | plus `allow-forms` | click yes, Enter yes | click yes, Enter yes | **sent (GET and POST), document lost** |
  | plus `form-action 'none'` | click yes, Enter yes | click yes, Enter yes | nothing sent, same document |

- **20 Runs in 20 s: far below D11's 1 s line.** Built pad, JSU-1's reference solution, and a second visible sandbox made at "loaded" holding React, Testing Library and user-event (1.5 MB). The old one was removed as Run was pressed. All eight tests passed in every Run.

  | Browser | Test sandbox start | Second sandbox start | Renderers |
  |---|---|---|---|
  | Chromium | median 37 ms, max 42 ms | median 32 ms, max 34 ms | 4 before, peak 14, 4 after |
  | Chrome | median 41 ms, max 46 ms | median 53 ms, max 83 ms | 4 before, peak 14, 4 after |

  The test sandbox held today's plain runtime. The React runtime (ticket 34) will take longer to parse there.
- **Two sandboxes on the page at once share one process,** in Chromium and in Chrome (3 of 3 each, with the old sandbox attribute too). While one looped for 2 s, the other was silent for 2 s; the page wasn't. So a Preview that loops while the tests run freezes them, and their cutoff keeps counting; a looping test freezes the Preview. D15's draft counted "two renderer processes per Run", which was wrong.
- **Decided by the human, Dec 26 2026: the Preview starts after the tests finish,** so nothing of the app runs while the tests do. In an ordinary Run of a `react-ts` problem the test sandbox is removed first, so only one sandbox is alive at a time. The spec ("Sandboxes") and D15's draft hold the rule; tickets 34, 36, 37, 39, 40, 43, 44 and 46 changed with it.
  - **The order matters: remove, then add.** A new sandbox added after a looping one was removed, even in the same step, was alive in 7 ms. Added before the removal, it waited 3.5 s for the loop to end. Four trials each, in Chromium and in Chrome.
- **Approved by the human, Dec 26 2026:** D14 and D23 as written. D22 in its short form, with the procedure in `CLAUDE.md` ("Suite time"), at the human's instruction; that is why it isn't "as drafted" in the spec. D5 itself is not edited, because accepted entries aren't: D22 replaces its revisit line.
- **Suite time:** 20.42 s before (20.36, 20.42, 20.51; 467 tests), 21.12 s after (20.90, 21.12, 21.40; 477 tests). It adds 0.70 s.
- **For ticket 44:** the plain form's Enter test presses a real key, because a script's own keydown submits nothing. Once the test sandbox drops real keys, a real Enter there should do nothing. So ticket 44 changes that test to assert that a real Enter in the test sandbox is dropped and submits nothing (decided by the human, Dec 26 2026). "Enter submits" stays proven by user-event in the test sandbox (ticket 34) and by a real key in the Preview (ticket 36).
- **For ticket 46:** until D17 allows inline styles, a `style` attribute in markup is ignored in the sandbox. This ticket's hidden tests set styles by script.
- The measuring script is `docs/private/trace-tools/twenty-runs.mjs` (git-ignored). The other probes were thrown away.
- **Hand check deferred, not skipped.** The pad with the sandbox drawn over it is still to be checked by hand. The steps are in `docs/private/bug-bash.md` (git-ignored), "Other things to check", the row from ticket 24.
