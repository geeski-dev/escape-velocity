# 28: Made-up problems open at `/made-up`

**What to build:** Under `pnpm dev`, `/made-up` lists the made-up problems and `/made-up/<id>` opens one in the pad, so a new kind of problem can be tried by hand before a real one exists. Neither route is in the production build.

**Blocked by:** 27 (A Run takes several files)

**Status:** done

**Runs:** cloud

Spec: `.scratch/pad-react-preview/spec.md`. Sections: Problem data (Made-up problems); Routes. User stories: 74, 75. Terms follow `GLOSSARY.md`.

**Acceptance criteria:**

- [x] `/made-up` lists the made-up problems with ticket 23's menu component. `/made-up/<id>` opens one in the pad.
- [x] One pure function of "is this a dev build" decides which routes exist. A Node test shows a production build has neither route and a dev build has both.
- [x] The main menu has no link to them.
- [x] **MADE-UP-TYPES-1** is the first problem there: a `ts` problem with two files, where the first imports the second, and with runtime hidden tests, a reference solution and at least one wrong solution. Ticket 30 adds its type tests. It neither solves nor resembles a bank problem or a sprint block.
- [x] A pure function lays a wrong solution's files over the reference solution's, so that a wrong solution runs as a whole set: the files it changes, and every other file from the reference solution (spec, "Problem data"). It has Node tests, and every test that runs a wrong solution goes through it, JSU-1's included. At least one of MADE-UP-TYPES-1's wrong solutions changes only one of its two files.
- [x] The reference solution passes, and each wrong solution fails exactly the tests listed for it.
- [x] Ticket 26's problem data test covers made-up problems too, and checks that each is marked made-up and that its ID starts with `MADE-UP-`.
- [x] The comment on the existing made-up manifests changes from "never appear in the app" to "only on the dev-only made-up route".
- [x] `GLOSSARY.md` gains "Made-up problem".
- [x] **Hand check:** build for production and confirm `/made-up` shows the not-found screen. (moved to the bug bash)
- [x] `pnpm test`, `pnpm lint` and `pnpm typecheck` pass. The suite's time before and after is in the Notes, as the median of three quiet runs (D22). Stop and tell the human if this ticket adds more than 5 s or the suite passes 60 s. If the median passes 45 s, propose the suite-speed ticket as the next one. Don't trim or skip a test.

**Notes:**

- **From the review of PR 29 (the human, Dec 27 2026):** nothing lays a wrong solution over the reference solution yet. JSU-1's test runs a wrong solution's one file directly, which is the whole set only because JSU-1 has one file. This ticket is the first to need the step, so it builds it.
- **The check that the folders on disk are exactly `PROBLEMS` will have to change** (`src/problems/problemDataErrors.test.ts`, "are the folders on disk, each named for its ID"). A made-up problem's folder has a manifest, so it counts as a problem's folder, but it is not in `PROBLEMS`. `src/problems/MADE-UP-NESTED` has no manifest, so it is not counted today.
- **Suite time (a cloud VM with 4 cores, so only the 5 s rule applies):** 42.04 s before (41.78, 42.04, 45.26; 692 tests), 44.74 s after (43.69, 44.74, 45.94; 722 tests). It adds 2.70 s. The "after" runs are the commit hook's own `pnpm test`, with nothing else running. Only the last is on the final code; the review's fixes between them changed comments and names. One "before" run was thrown out and done again, because work had started beside it.
- **The production check was also done by script:** in a real `pnpm build`, `/made-up` and `/made-up/MADE-UP-TYPES-1` show the not-found screen, and the main menu offers Orbit and Ascension only. The hand check is still in the bug bash.
- **Decided while building:**
  - A problem is "marked made-up" when its title starts with "Made-up", because the list and the pad both show the title. The spec doesn't say what the mark is.
  - `/made-up/<id>` always uses the ID, even for a problem written as Ascension.
  - The made-up problems' data is still inside the production bundle, though no route reaches it. The ticket asks only for the routes to be absent.
  - The content and the app code share a pull request, in separate commits, because this ticket asks for both and a made-up problem can't spoil practice.
- **Known limits, both waiting on other tickets:**
  - The pad edits only the first file until ticket 32, so MADE-UP-TYPES-1 opens and runs but can't be solved by hand yet.
  - A wrong solution that imports a file it doesn't change can't be type-checked (ticket 30's decision). So the one that changes only `solution.ts` imports nothing.
- **Not checked:** whether MADE-UP-TYPES-1 resembles a sprint block. That content is private. Nothing in the question bank resembles it.
- **Existing tests changed:** "are the folders on disk, each named for its ID" now expects the real and the made-up problems together, as this ticket says. JSU-1's tests run its wrong solutions through the new step, with the same assertions.
- **Code review findings, decided by the agent:**
  - Fixed: three comments that didn't tell real problems from made-up ones. They were stale or could be misread.
  - Fixed: `AreaScreens` is now `AreaDetails`, because it holds no screens.
  - Fixed: the unused default on `WrongSolution`'s type parameter is gone.
  - Fixed: the "Made-up" pattern was written twice in one test, in two forms.
  - Skipped: one pull request for content and app code. The reason is above.
  - Skipped: "area" is not in `GLOSSARY.md`. It is a code name with a comment where it is defined, not a word for the user.
  - Skipped: a shared helper for the two problems' browser tests. It would rewrite JSU-1's tests, which this ticket doesn't ask for. Worth doing when a third problem arrives.
  - Skipped: the extra test that no real problem is marked made-up. It is small, and it keeps the mark meaningful.
  - Skipped: the dev check in the bug-bash row. It takes a few seconds and is the only look at the list by eye.
