# Kickoff — from docs to the first `/implement`

Temporary checklist (Dec 18 2026). Delete it once feature 1 is underway.

The commands in step 2 are `WORKFLOW.md` §0 from ai-harness-template, plus two additions for this folder: parking the docs before scaffolding, and copying them back after. Steps 1 to 5 were completed on Dec 18.

## 1. Decisions (done Dec 18)

Grant confirmed the four that gate the build: O1 (the product doc replaces SPEC.md), O3 (runner spike first), O6 (what the tests panel shows) and O7 (no server in v0).

Six are still open in `docs/product.md`: O2, O4, O5, O8, O9, O10. Each can wait until its feature comes up.

## 2. Scaffold and add the harness

```sh
cd ~/Code
mv escape-velocity escape-velocity-docs          # the scaffolder needs an empty folder
pnpm create vite escape-velocity --template react-ts     # linter: ESLint; "install and start now?": No
cd escape-velocity
git init -b main
corepack use pnpm@12
rsync -a --ignore-existing --exclude .git --exclude DECISIONS.md --exclude starter ~/Code/ai-harness-template/ .
cp ~/Code/ai-harness-template/starter/DECISIONS.md .
cat ~/Code/ai-harness-template/.gitignore >> .gitignore   # then remove duplicate lines
npm pkg set scripts.test="vitest run --passWithNoTests" scripts.typecheck="tsc -b" scripts.install-hooks="sh scripts/install-hooks.sh"
pnpm add -D vitest
pnpm run install-hooks
pnpm test && pnpm lint && pnpm typecheck
git add -A && git commit -m "chore: start from ai-harness-template"
```

## 3. Bring the docs back

```sh
mkdir -p docs/archive
cp ../escape-velocity-docs/GLOSSARY.md .
cp ../escape-velocity-docs/docs/*.md docs/
cp ../escape-velocity-docs/SPEC.md docs/archive/SPEC-v0.2.md
git add -A && git commit -m "docs: add product doc, glossary and question bank"
```

Check `docs/` holds `product.md`, `question-bank.md`, `question-bank-later.md` and this file, then remove `~/Code/escape-velocity-docs` yourself.

## 4. Fill in the top of CLAUDE.md

Replace the placeholder heading, description and stack line with:

```md
# Escape Velocity

A local, CoderPad-style practice app for coding interview reps, built for one user on one machine.
Roadmap and standing rules: `docs/product.md`. Problems: `docs/question-bank.md`.

Stack: Vite + React + TypeScript (strict) frontend. Vitest, ESLint + Prettier, Zod. pnpm.
```

- The template's stack line also says "Hono API". Leave it out until v1 adds the server, and record that change in `DECISIONS.md` then.
- In Commands, `pnpm dev` is frontend only for now.
- Commit: `docs: describe the project in CLAUDE.md`.
- Start `claude` and run `/status` and `/hooks` to check the settings loaded.

## 5. Runner spike (done Dec 18)

The spike answered yes: TypeScript and TSX compile in the browser, run in a sandboxed iframe and are tested there. Its notes are in `docs/runner-spike-notes.md`, and `docs/product.md` lists the starting point and the known issues. None of the spike's code is in this repo.

## 6. First grill: feature 1, `pad-run-ts`

Fresh session in the terminal, plan mode off, browser tools off (`/chrome`). Check `/status` shows Claude Code 2.1.348 or newer, the version the harness settings were tested on.

```
/grill-me A local CoderPad-style pad: open the seed problem JSU-1 (debounce), write TypeScript in a Monaco editor, press Run, and see console output and per-test results from hidden tests.
Already decided: docs/product.md is the roadmap and its Product rules hold. This is feature 1 (pad-run-ts) of v0. Frontend only: no server, no database. The runner follows the approach proven in docs/runner-spike-notes.md: esbuild-wasm in the parent page bundles the user's file and the hidden test; each Run uses a fresh sandboxed iframe with the test runtime inlined in srcdoc; console output and results return over postMessage; hidden tests use a small test() with chai's expect and @sinonjs/fake-timers for the clock. The tests panel shows each test's name, result and failing assertion, never its source. Terms follow GLOSSARY.md. JSU-1's contract and Core are in docs/question-bank.md.
Constraint: 3–4 demoable slices, 30–60 minutes each.
Out of scope: React preview, CSS/Tailwind, mock API, multi-file problems, interview mode, Orbit, Ascension and timers, saving attempts, theme, AI, any problem other than JSU-1.
```

Then, in the same session: `/to-spec` → `/red-team .scratch/pad-run-ts/spec.md` → `/to-tickets`. After that, one fresh session per ticket with `/implement`.

## Features after this one

| # | Feature | Seeds |
|---|---|---|
| 2 | `pad-react-preview` | STATE-1, SCHEMA-1 |
| 3 | `pad-mock-api` | APP-1, API-1, DBG-1 |
| 4 | `pad-interview-mode` | — |
| 5 | `modes-timer` | — |
| 6 | `attempt-log` | — |
| 7 | `base-theme` | — |
