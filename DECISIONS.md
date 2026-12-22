# Decisions

Decisions about this project that someone could reasonably reverse: module boundaries, data model,
dependencies, external services.
Accepted entries are not edited; supersede them with a new entry.
Format: decision / why / cost / rejected alternative / revisit when.
Agents: read this before any architectural change. An agent may draft an entry; the human approves it
before it is committed. Append, never rewrite.
Rules about how the agent works live in `CLAUDE.md`. Their reasoning lives in the ai-harness-template
repo's `DECISIONS.md`.

<!-- First entry is D1. Copy this shape:
## D1 — <decision in a few words>
- **Date / status:** YYYY-MM-DD / proposed | accepted | superseded by Dn
- **Decision:**
- **Why:**
- **Cost:**
- **Rejected alternative:**
- **Revisit when:**
-->

## D5 — Tests run in two Vitest projects: Node and headless Chromium
- **Date / status:** 2026-12-19 / accepted
- **Decision:** pure logic is tested in Node. The runner and the mounted-pad tests run in Vitest's browser mode with Playwright's Chromium. Both run on every `pnpm test`. Adds `@vitest/browser-playwright` and `playwright`.
- **Why:** a sandboxed iframe only behaves like one in a real browser, and the agent can't start a dev server; Vitest starts and stops its own.
- **Cost:** a browser download on each machine; slower tests; only Chromium is checked.
- **Rejected alternative:** jsdom (no real sandbox); Playwright end-to-end tests against a preview server.
- **Revisit when:** `pnpm test` takes more than about 30 seconds, or another browser must be supported.

## D6 — The app's UI uses Tailwind with a fixed set of theme tokens
- **Date / status:** 2026-12-19 / accepted
- **Decision:** Tailwind 4 styles the app. Colour and font come only from eleven named tokens in one theme file.
- **Why:** the human's choice; the later cosmic theme then changes values in one place.
- **Cost:** a build plugin and a second styling vocabulary next to Monaco's own theme.
- **Rejected alternative:** plain CSS files.
- **Revisit when:** `base-theme` (feature 7) needs tokens this set doesn't have.

## D1 — The runner compiles in the page and runs in a fresh sandboxed iframe
- **Date / status:** 2026-12-19 / accepted
- **Decision:** esbuild-wasm bundles the user's file with the hidden test in the page. Each Run uses a new iframe (`sandbox="allow-scripts"`) with the runtime inlined and a no-network Content Security Policy, delivered by a meta tag in `srcdoc`. Results return by `postMessage`.
- **Why:** no server is needed in v0, and an infinite loop or a crash can't harm the page.
  - Proven by the runner spike, in Chromium: esbuild-wasm compiling in the page; a fresh `sandbox="allow-scripts"` iframe with the runtime inlined in `srcdoc`; results over `postMessage`; the page staying responsive through `while (true) {}`, with a 5 s stop removing the iframe.
  - New in this feature, not tried by the spike: the no-network policy (the spike left the network open); the runner-owned clock (in the spike the hidden test installed fake-timers itself); rejecting unknown imports at compile time (the spike failed them at run time).
- **Cost:** a 14 MB wasm download on first load; the runtime is re-parsed every Run; user code shares a realm with the test runner, so a pass can be forged (open decision O11).
- **Rejected alternative:** running code on a local server (no server exists in v0); `sucrase` (no bundling); an iframe served by Vite (needs an open CORS setting).
- **Revisit when:** a pass must be trustworthy, or a problem needs real Node APIs.

## D8 — Browser tests run in full Chromium, not Playwright's headless shell
- **Date / status:** 2026-12-22 / accepted
- **Decision:** the Chromium test project launches Playwright's full Chromium build in its new headless mode (`channel: 'chromium'` in `vitest.config.ts`), not the default headless shell. This narrows D5; the rest of D5 stands.
- **Why:** the headless shell runs a sandboxed iframe in the page's own process. A sandbox stuck in `while (true) {}` froze the test page there, the cutoff never fired and `pnpm test` hung. Full Chromium gives the sandbox its own process, as desktop Chrome does, and D1's claim that an infinite loop can't harm the page rests on that.
  - Probed on Dec 21 2026 with Playwright 1.66.1 (Chromium 161): the headless shell froze; the shell with `--site-per-process` stayed responsive; full Chromium stayed responsive.
- **Cost:** tests depend on the full Chromium build being installed (it was already in Playwright's download on this machine). Its start-up cost was not measured on its own; the whole suite ran in about 5 seconds on Dec 22. If the option is ever removed, the infinite-loop tests hang the run and do not fail.
- **Rejected alternative:** the headless shell with `--site-per-process` (the smallest change, but the shell stays a different build from the browser the user runs); dropping the infinite-loop tests and checking by hand.
- **Revisit when:** Vitest or Playwright changes its default headless browser, or the suite's start-up time starts to matter.

## D9 — The no-network policy stays
- **Date / status:** 2026-12-22 / accepted
- **Decision:** the no-network Content Security Policy from D1 is kept after ticket 04, and nothing is deferred to feature 3. D1 stands as written; this records the result of trying the policy it lists as new.
- **Why:** the policy was tried in ticket 04 and the runner works under it. Every runner and pad test from before the ticket passes with the policy in place and the sandbox attributes unchanged. `fetch` from user code is rejected and an image request never loads (commit 9fa51b0, PR #4).
- **Cost:** resource requests from user code (`fetch`, XHR, images, scripts, styles) are blocked, so a later feature that needs one has to change the policy on purpose. The policy doesn't stop the sandbox navigating itself, which still sends one request (the spec's "Known gaps"). Only Chromium was checked.
- **Rejected alternative:** deferring the policy to feature 3, which the spec's stop-and-defer rule kept ready in case the policy broke the runner. It didn't.
- **Revisit when:** feature 3 settles where the mock API runs (open decision O2): the real-server route means allowing that one origin.
