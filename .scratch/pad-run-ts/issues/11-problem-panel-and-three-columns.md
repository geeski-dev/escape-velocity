# 11: Problem panel and three columns

**What to build:** The user can read the problem beside the editor. The pad has three fixed columns, the problem panel shows JSU-1 from its manifest, and the layout holds with DevTools open beside it, at about 1,000 px wide.

**Blocked by:** 10

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The problem panel shows ID, title, difficulty, Target, Window, prompt, contract, the contract notes under the signature, and Core. It reads all of them from the manifest and shows nothing else.
- [ ] A small helper renders backtick code spans as inline code and `**bold**` as bold. The two don't nest, nothing else is interpreted, and there is no markdown library.
- [ ] The same helper renders inline code in the tests panel's test names and failure messages, and in the console's test-name headings.
- [ ] In Node: a code span and a bold span each render, and text with neither is left as typed.
- [ ] Three fixed columns: problem panel, editor, and a right column with the tests panel above the console. No draggable splitters.
- [ ] Widths follow "Pad": the problem panel about 22% with a 220 px minimum, the right column about 30% with a 280 px minimum, the editor the rest and always the widest.
- [ ] Text in the problem panel, tests panel and console wraps. The editor scrolls sideways for long lines.
- [ ] **This ticket owns the 1,000 px check.** It is its own mounted-pad test in Chromium: with the viewport 1,000 px wide, the page has no horizontal scroll and the problem panel, editor, tests panel and console are all visible.
- [ ] Colour and font come from the theme tokens only.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- Below about 1,000 px the layout is not designed. No other responsive work.
- Two helpers in `src/pad/Pad.browser.test.tsx`, `testRows` and `consoleGroups`, read the page's HTML structure. If they break when the layout changes, switch them to role and text lookups.
