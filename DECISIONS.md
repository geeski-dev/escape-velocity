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
