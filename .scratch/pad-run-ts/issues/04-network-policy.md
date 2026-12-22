# 04: The network policy

**What to build:** Requests made by user code are blocked. The sandbox carries the Content Security Policy from "Sandbox", delivered by a meta tag in `srcdoc`.

**Blocked by:** 02

**Status:** ready-for-agent

Spec: `.scratch/pad-run-ts/spec.md`. Section names below refer to it. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] The `srcdoc` carries the policy `default-src 'none'; script-src 'unsafe-inline' 'unsafe-eval'` in a meta tag placed before the runtime's script.
- [ ] `fetch` from user code is rejected.
- [ ] An image request from user code never loads.
- [ ] Every runner test that existed before this ticket still passes under the policy, with the iframe's sandbox attributes unchanged.
- [ ] The sandbox and the policy are not loosened to make anything pass.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. If the whole `pnpm test` run goes over about 30 seconds, stop and tell the human; don't trim tests.

**Notes:**

- **Stop-and-defer rule.** The spike never tried this policy. If it breaks the runner, stop, tell the human what broke, and leave the policy out; it defers to feature 3. Don't change the policy or the sandbox attributes to get green.
- No other ticket is blocked by this one, so a deferral stops nothing else. Do it in number order anyway, so later tickets are built under the policy.
- Self-navigation of the iframe is a known gap and not part of this ticket.
