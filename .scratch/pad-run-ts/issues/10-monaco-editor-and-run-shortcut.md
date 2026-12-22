# 10: Monaco editor and the Run shortcut

**What to build:** The text box becomes a real editor: Monaco, bundled locally, with TypeScript highlighting and strict errors underlined as the user types. Cmd+Enter or Ctrl+Enter starts a Run from anywhere in the pad.

**Blocked by:** 09

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add monaco-editor@0.58.0 @monaco-editor/react@4.7.0`.

**Acceptance criteria:**

- [ ] Monaco comes from the `monaco-editor` package bundled into the app, with its workers wired for Vite. Nothing loads from a CDN.
- [ ] Editor settings are those in "Pad": one file labelled `solution.ts`, TypeScript with strict checking, the `vs-dark` theme, suggestions and hover on, minimap off.
- [ ] The editor opens with JSU-1's starter.
- [ ] Strict type errors are underlined as the user types and never block Run.
- [ ] Cmd+Enter and Ctrl+Enter start a Run from the editor and from anywhere else in the pad.
- [ ] Mounted-pad test in Chromium: with focus in the editor, the shortcut starts a Run of the starter, eight failed rows appear, and the editor's text is the same afterwards.
- [ ] Mounted-pad test in Chromium: from mounting the pad through a finished Run, every request the page makes goes to its own origin.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- If a config change turns out to be needed for the workers, say why and ask first.
- Monaco's internals are not tested. Matching Monaco's theme to the tokens belongs to `base-theme`.
- The smoke test is owned by ticket 12 and the 1,000 px check by ticket 11.
