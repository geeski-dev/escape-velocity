# 28: Made-up problems open at `/made-up`

**What to build:** Under `pnpm dev`, `/made-up` lists the made-up problems and `/made-up/<id>` opens one in the pad, so a new kind of problem can be tried by hand before a real one exists. Neither route is in the production build.

**Blocked by:** 27 (A Run takes several files)

**Status:** ready-for-agent

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Problem data (Made-up problems); Routes. User stories: 74, 75. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [ ] `/made-up` lists the made-up problems with ticket 23's menu component. `/made-up/<id>` opens one in the pad.
- [ ] One pure function of "is this a dev build" decides which routes exist. A Node test shows a production build has neither route and a dev build has both.
- [ ] The main menu has no link to them.
- [ ] **MADE-UP-TYPES-1** is the first problem there: a `ts` problem with two files, where the first imports the second, and with runtime hidden tests, a reference solution and at least one wrong solution. Ticket 30 adds its type tests. It neither solves nor resembles a bank problem or a sprint block.
- [ ] The reference solution passes, and each wrong solution fails exactly the tests listed for it.
- [ ] Ticket 26's problem data test covers made-up problems too, and checks that each is marked made-up and that its ID starts with `MADE-UP-`.
- [ ] The comment on the existing made-up manifests changes from "never appear in the app" to "only on the dev-only made-up route".
- [ ] `GLOSSARY.md` gains "Made-up problem".
- [ ] **Hand check:** build for production and confirm `/made-up` shows the not-found screen.
- [ ] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.
