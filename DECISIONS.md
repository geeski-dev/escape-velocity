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
