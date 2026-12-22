# 01: App shell, tokens and both test projects

**What to build:** The Vite starter page is gone and the app opens into an empty pad shell: a plain text box, a Run control that does nothing yet, and a console area. The shell is styled with Tailwind from the eleven theme tokens only. `pnpm test` runs two Vitest projects, Node and headless Chromium, each with one real test.

**Blocked by:** None (can start immediately)

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add -D tailwindcss@4.3.5 @tailwindcss/vite@4.3.5 @vitest/browser-playwright@5.1.2 playwright@1.66.1`.
- Runs `pnpm exec playwright install chromium` (a one-time browser download).
- Approves two config changes when asked: the Tailwind plugin in the Vite config, and a new Vitest config with two projects.

**Acceptance criteria:**

- [ ] The Vite starter page, its styles and its assets are removed.
- [ ] The app opens into the pad shell with a plain text box, a Run control and a console area. Nothing runs yet.
- [ ] One theme file defines exactly the eleven tokens named in "Styling", with values copied from `docs/design-tokens.md`. Nine are colour variables and two are font variables.
- [ ] The theme file clears Tailwind's default colour palette, so the nine colour tokens are the only named colours.
- [ ] Components take colour and font from the tokens only. No raw colour values, no font files, no CDN fonts.
- [ ] The temporary console formatting exists as a pure module: strings and numbers as they are, other values as JSON, and `String(value)` for anything JSON can't handle. It never throws.
- [ ] Node project: a test proves the temporary formatting never throws on a circular reference, a bigint, `undefined` and a function.
- [ ] Chromium project: a test mounts the shell in the real browser and finds the text box, the Run control and the console area.
- [ ] `@vitest/browser-playwright` matches the installed Vitest version exactly.
- [ ] The human is asked to approve `DECISIONS.md` entries D5 and D6 from the spec's drafts. They are committed only once approved.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- The human updates the stack line in `CLAUDE.md` for Tailwind.
- Tailwind's default font families are left in place (see "Styling").
