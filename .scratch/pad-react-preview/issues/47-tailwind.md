# 47: Tailwind on problems that switch it on

**What to build:** Tailwind classes work in the tests and the Preview of a problem that switches Tailwind on, and the styles are there before the app renders.

**Blocked by:** 46 (CSS files style the tests and the Preview)

**Status:** ready-for-agent

**Runs:** cloud

**Merge:** human (changes `vite.config.ts`, a protected file)

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Compiler (Tailwind); Config changes; D19. User stories: 72, 73. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] **First:** a test in Chromium builds CSS for a known class list with the installed `tailwindcss`'s `compile()`. If it can't run in the page, stop and tell the human.
- [ ] When the manifest switches Tailwind on, the page takes class names from every user file and builds the CSS before either sandbox starts. Both get the same CSS.
- [ ] Tailwind's stylesheet, with Preflight, comes first. The user's CSS files follow in import order, each passed through Tailwind so `@theme` and `@apply` work.
- [ ] The pure **Tailwind class names** module finds the classes in `className` strings, template literals and arrays, with Node tests on fixed texts.
- [ ] **MADE-UP-TW-1** has a reference solution and wrong solutions. Its hidden test reads the computed styles of a few utility classes, `hidden` and an arbitrary value among them, and a Preflight reset on a heading. Its entry file logs the same values from the Preview.
- [ ] MADE-UP-REACT-1, with Tailwind off, gets no style from a Tailwind class name and has no Preflight.
- [ ] **Config (`vite.config.ts`), approved by the human on 2026-12-30, so don't ask:** Vite serves Tailwind's stylesheets as text.
- [x] D19 is committed (approved by the human, 2026-12-30).
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
