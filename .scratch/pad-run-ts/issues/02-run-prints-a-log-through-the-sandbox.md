# 02: Run prints a log through the sandbox

**What to build:** The user types a `console.log` line in the text box, presses Run, and sees it in the console. The runner compiles the code in the page and executes it in a fresh sandboxed iframe, and the status line says when the file has finished loading.

**Blocked by:** 01

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Before starting, the human does:**

- Runs `pnpm add esbuild-wasm@0.28.2`.
- Approves the sandbox-runtime build step in the Vite config when asked (and the matching Vitest config change, if one is needed).

**Acceptance criteria:**

- [ ] The runner has the interface in "Runner interface": prepare, and run with a listener and a handle that discards the Run.
- [ ] Until the compiler is ready the Run control reads "Preparing…" and is disabled. If the compiler fails to load, the status shows "Compiler failed to load" with the error text and a prompt to reload.
- [ ] Run compiles the user's code in the page with esbuild-wasm. The user's file is named `solution.ts`.
- [ ] Each Run creates a fresh, invisible iframe with `sandbox="allow-scripts"` and no `allow-same-origin`. The sandbox runtime is built ahead of time into a string and inlined in `srcdoc`; the iframe fetches nothing. One build step serves the app and both test projects.
- [ ] The runner emits "started", then "console" for each call (level and text), then "loaded" once the compiled script has finished evaluating.
- [ ] The console shows `log`, `info`, `warn`, `error` and `debug`, visibly distinguished by level, using the temporary formatting from ticket 01.
- [ ] The status reads "Running…" and then "Sandbox live: listening for late output" once "loaded" arrives.
- [ ] A log from a real timer that fires after "loaded" still arrives.
- [ ] Pressing Run clears the console at once. The Clear button empties the console.
- [ ] Starting a Run discards the earlier one: its iframe is removed and its events are ignored from then on.
- [ ] The page accepts a message only if it comes from the current Run's iframe and carries the current Run's identifier.
- [ ] User code can't read the page's document or its storage.
- [ ] Each behaviour above is tested through the runner's interface in the Chromium project.
- [ ] The human is asked to approve `DECISIONS.md` entry D1 from the spec's draft. It is committed only once approved.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- `docs/runner-spike-notes.md`, "What broke along the way": items 1 (which esbuild-wasm entry to import) and 6 (escaping the inlined script) apply here.
- The network policy is ticket 04. Compile errors, load errors and the cutoff are ticket 03. Pass-through to DevTools is ticket 13.
