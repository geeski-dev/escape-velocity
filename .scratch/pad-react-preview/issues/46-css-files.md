# 46: CSS files style the tests and the Preview

**What to build:** `import './App.css'` styles the user's app the normal way, and the hidden tests see the same styles as the Preview.

**Blocked by:** 35 (React types in the editor and the type rows); 36 (The Preview shows the app)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (loosens the sandbox's policy)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Compiler (CSS); Sandboxes (The policy); Type checker (CSS imports); D17. User stories: 22, 71. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] CSS files imported by the user's code are bundled into one stylesheet, the same one in both sandboxes: every file reached from the entry file, in import order (from the first file, when there is no entry file), then any reached only from the hidden test. It is plain global CSS, with no CSS modules.
- [ ] A value set only in a CSS file that `main.tsx` imports is seen by a hidden test and by the Preview.
- [ ] The policy gains `style-src 'unsafe-inline'` and nothing else. `url()` loads stay blocked. D17 is already committed (approved by the human, 2026-12-30).
- [ ] MADE-UP-REACT-1 gains `App.css`. A hidden test reads a width and a `display: none` that come only from that file, and the entry file logs the same values from the Preview.
- [ ] A `background-image: url(…)` and an `@font-face` source each give a policy violation and no request, in both sandboxes. Feature 1's `fetch` and image tests still pass.
- [ ] `import './App.css'` gives no error in the type rows. The checker's type libraries get one declaration for `*.css`.
- [ ] It gives no underline in the editor. Run Monaco first to see whether it reports one, add the same declaration only if it does, and record the answer in Notes.
- [ ] Importing a `.css` file that doesn't exist gives "There is no file named X."
- [ ] A CSS file's editor tab is highlighted as CSS.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- In an ordinary Run the two sandboxes are never alive together, so a test that compares their styles compares two sets of events, not two iframes.
- Until this ticket's policy change, a `style` attribute in markup is ignored in the sandbox (found in ticket 24).
